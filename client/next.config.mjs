/** @type {import('next').NextConfig} */
const nextConfig = {
    webpack: (config, { isServer }) => {
        // Suppress antd compatibility warnings
        if (!isServer) {
            config.resolve.alias = {
                ...config.resolve.alias,
            };
        }
        return config;
    },
    // Suppress console warnings in production
    onDemandEntries: {
        maxInactiveAge: 25 * 1000,
        pagesBufferLength: 2,
    },
};

export default nextConfig;
