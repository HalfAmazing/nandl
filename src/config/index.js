// 配置文件

// 科大讯飞API配置
const xunfeiConfig = {
  APP_ID: process.env.REACT_APP_XUNFEI_APP_ID || 'f1f3bc10',
  API_KEY: process.env.REACT_APP_XUNFEI_API_KEY || 'c6aeaa1e739c4673ac4dedd1230c4a68',
  API_SECRET: process.env.REACT_APP_XUNFEI_API_SECRET || 'NjY3MDg5ODdhNzBiYTk2ZWE0YTQ5Njkw'
};

// 其他配置
const appConfig = {
  // 应用配置
  appName: '普通话测试',
  version: '1.0.0',
  // 录音配置
  audioConfig: {
    sampleRate: 16000,
    channels: 1,
    bitDepth: 16
  }
};

export { xunfeiConfig, appConfig };