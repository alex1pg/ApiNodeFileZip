import Fastify, { type FastifyServerOptions } from 'fastify';

const buildApp = async (options: FastifyServerOptions & { swagger?: boolean }) => {
    const app = Fastify(options);

    return app;
};

export default buildApp;