const BRAND_COLOR = '#89CFF0';
const ICON_PATH = './assets/icon.png';

module.exports = {
  expo: {
    name: '浪漫餐厅',
    slug: 'romantic-harbor',
    version: process.env.APP_VERSION || '0.1.0',
    orientation: 'portrait',
    userInterfaceStyle: 'light',
    icon: ICON_PATH,
    plugins: [
      'expo-asset',
      'expo-font',
      [
        'expo-av',
        {
          microphonePermission: false,
        },
      ],
      [
        'expo-splash-screen',
        {
          image: ICON_PATH,
          imageWidth: 180,
          resizeMode: 'contain',
          backgroundColor: BRAND_COLOR,
        },
      ],
    ],
    assetBundlePatterns: ['**/*'],
    android: {
      package: 'com.romanticharbor.merge',
      versionCode: Number(process.env.ANDROID_VERSION_CODE || 1),
      // 应用内更新拉起系统安装器所需权限
      permissions: ['REQUEST_INSTALL_PACKAGES'],
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: BRAND_COLOR,
      },
      edgeToEdgeEnabled: true,
    },
    ios: {
      supportsTablet: false,
      bundleIdentifier: 'com.romanticharbor.merge',
    },
    web: {
      bundler: 'metro',
      output: 'single',
      favicon: './assets/icon.png',
    },
  },
};
