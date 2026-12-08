import app from './index';

app.listen({ port: Number(process.env.PORT || 3001), hostname: '0.0.0.0' });
console.log(`API listening on ${app.server?.port}`);
