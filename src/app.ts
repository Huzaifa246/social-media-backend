import express, { Express } from 'express';
import { ChattyServer } from './setupServer';
import databaseConnection from './setupDatabase';
import { config } from './config';

class Application {
  public initialize(): void {
    this.loadConfig();
    databaseConnection();
    const app: Express = express(); // express instance
    const server: ChattyServer = new ChattyServer(app); //app from setupServer & new is calling constructor
    server.start();
  }
  private loadConfig(): void {
    config.validateConfig();
  }
}
const application: Application = new Application(); // initializing the application class
application.initialize(); // & calling its method
