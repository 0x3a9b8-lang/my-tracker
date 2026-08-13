module.exports = function (api) {
    api.cache(true);
    return {
        presets: [
            ['babel-preset-expo', { jsxImportSource: 'nativewind' }]
        ],
        plugins: [
            ['transform-inline-environment-variables', {
              include: ['EXPO_PUBLIC_GS_ENDPOINT']
            }],
            [
                'module-resolver',
                {
                    root: ['./'],
                    alias: {
                      '@api': './src/api',
                      '@app': './src/app',
                      '@components': './src/components',
                      '@constants': './src/constants',
                      '@context': './src/context',
                      '@features': './src/features',
                      '@hooks': './src/hooks',
                      '@hocs': './src/hocs',
                      '@localization': './src/localization',
                      '@types': './src/types',
                      '@state': './src/state',
                      '@utils': './src/utils',
                      '@mocks': './src/mocks',
                      '@assets': './assets',
                      assets: './assets'
                    }
                }
            ],
            [
                'dotenv-import',
                {
                    moduleName: '@env',
                    path: './.env',
                    allowUndefined: false
                }
            ],
            'react-native-reanimated/plugin'
        ]
    };
};
