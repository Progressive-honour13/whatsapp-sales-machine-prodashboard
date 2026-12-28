// Loaded before the server. It listens on this computer only, so nobody on the same Wi-Fi can open the test site.
import net from 'node:net';const listen=net.Server.prototype.listen;
net.Server.prototype.listen=function(port,...rest){if(typeof port==='object')return listen.call(this,port,...rest);if(typeof rest[0]==='string')rest.shift();return listen.call(this,Number(port),'127.0.0.1',...rest)};
