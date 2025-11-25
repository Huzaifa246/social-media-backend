import dotenv from 'dotenv';
import bunyan from 'bunyan';
dotenv.config();

class Config {
  DATABASE_URL: string | undefined;
  JWT_TOKEN: string | undefined;
  NODE_ENV: string | undefined;
  SECRET_KEY_ONE: string | undefined;
  SECRET_KEY_TWO: string | undefined;
  CLIENT_URL: string | undefined;
  REDIS_HOST: string | undefined;

  private readonly DEFAULT_DATABASE_URL =
    'mongodb://127.0.0.1:27017/chatyapp-backend';

  constructor() {
    this.DATABASE_URL = process.env.DATABASE_URL || this.DEFAULT_DATABASE_URL;
    this.JWT_TOKEN = process.env.JWT_TOKEN || '1234';
    this.NODE_ENV = process.env.NODE_ENV;
    this.SECRET_KEY_ONE = process.env.SECRET_KEY_ONE || '';
    this.SECRET_KEY_TWO = process.env.SECRET_KEY_TWO || '';
    this.CLIENT_URL = process.env.CLIENT_URL || '';
    this.REDIS_HOST = process.env.REDIS_HOST || '';
  }

  public createLogger(name: string): bunyan {
    return bunyan.createLogger({ name, level: 'debug' });
  }

  //Validate method of config
  public validateConfig(): void {
    console.log(this, 'returns all values');
    //Object.entries() destructor and returns an array
    for (const [key, value] of Object.entries(this)) {
      // on (this) all the values are there as they are targeting all objects
      if (value === undefined) {
        throw new Error(`Configuration ${key} is undefined`);
      }
    }
  }
}

export const config: Config = new Config(); // export an instance of the class
