import { Server } from 'node:http';

const listen = Server.prototype.listen;
Server.prototype.listen = function (_port, callback) {
  this.once('listening', () => process.send({ port: this.address().port }));
  return listen.call(this, 0, '127.0.0.1', callback);
};
await import('../server.js');
