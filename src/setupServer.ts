import {
  Application,
  json,
  urlencoded,
  Response,
  Request,
  NextFunction,
} from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import cookieSession from 'cookie-session';
import HTTP_STATUS from 'http-status-codes';
//These 3 import
import { Server } from 'socket.io';
import { createClient } from 'redis';
import { createAdapter } from '@socket.io/redis-adapter';

import 'express-async-errors';
import compression from 'compression';
import { config } from './config';
import applicationRoutes from './routes';
import {
  CustomError,
  IErrorResponse,
} from './shared/globals/helpers/error-handler';
import Logger from 'bunyan';

const SERVER_PORT = 5000;
const log: Logger = config.createLogger('setup-server'); // setup-server name of file - for logging purpose

export class ChattyServer {
  private app: Application; // instance of express

  constructor(app: Application) {
    this.app = app;
  }
  //Methods
  public start(): void {
    this.securityMiddleware(this.app);
    this.standardMiddleware(this.app);
    this.routesMiddleware(this.app);
    this.globalErrorHandler(this.app);
    this.startServer(this.app);
  }
  private securityMiddleware(app: Application): void {
    app.use(
      cookieSession({
        name: 'session', // name of the cookie and when ever we load balance in aws it will be used
        // process.env.COOKIE_KEY
        keys: [config.SECRET_KEY_ONE!, config.SECRET_KEY_TWO!], // keys to encrypt the cookie
        maxAge: 24 * 7 * 3600000, // valid for 7 days
        secure: config.NODE_ENV !== 'development', //&& if != developement then nodeenv(TRUE),  false in local, but for production should be true
      }),
    );
    app.use(hpp());
    app.use(helmet());
    app.use(
      cors({
        origin: config.CLIENT_URL, //http://localhost:3000
        credentials: true,
        // optionsSuccessStatusCode: 200,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      }),
    );
  }
  private standardMiddleware(app: Application): void {
    app.use(compression());
    app.use(json({ limit: '50mb' }));
    app.use(urlencoded({ extended: true, limit: '50mb' })); // for passing data in useform
  }

  private routesMiddleware(app: Application): void {
    applicationRoutes(app);
  }

  //Handles every error inside over application
  private globalErrorHandler(app: Application): void {
    //handling all invalid urls
    app.all('*', (req: Request, res: Response) => {
      res.status(HTTP_STATUS.NOT_FOUND).json({
        message: `${req.originalUrl} not found`,
      });
    });

    //custom error handler
    app.use(
      (
        error: IErrorResponse,
        req: Request,
        res: Response,
        next: NextFunction,
      ) => {
        log.error(error);
        if (error instanceof CustomError) {
          return res.status(error.statusCode).json(error.serializeErrors());
        }
        next();
      },
    );
  }

  private async startServer(app: Application): Promise<void> {
    try {
      const httpServer: http.Server = new http.Server(app);
      const socketIO: Server = await this.createSocketIO(httpServer);
      this.startHttpServer(httpServer);
      this.socketIOConnection(socketIO);
    } catch (err) {
      log.error(err);
    }
  }

  // it wont take app server (app: Application) but will take Http server
  private async createSocketIO(httpServer: http.Server): Promise<Server> {
    // io is type server so we will return server instead of VOID
    const io: Server = new Server(httpServer, {
      cors: {
        origin: config.CLIENT_URL,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      },
    });
    const pubClient = createClient({ url: config.REDIS_HOST }); // publish client
    const subClient = pubClient.duplicate(); // subscription client
    await Promise.all([pubClient.connect(), subClient.connect()]);
    io.adapter(createAdapter(pubClient, subClient));
    return io;
  }

  private startHttpServer(httpServer: http.Server): void {
    log.info(`Server started with Process ID", ${process.pid}`);
    httpServer.listen(SERVER_PORT, () => {
      log.info(`Server is listening on port ${SERVER_PORT}`);
    });
  }
  private socketIOConnection(io: Server): void {}
}
