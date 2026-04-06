// 科大讯飞API封装

import { xunfeiConfig } from '../config';

// 从配置文件获取API密钥
const { APP_ID, API_KEY, API_SECRET } = xunfeiConfig;

/**
 * 生成鉴权签名
 * @param {string} apiKey - API密钥
 * @param {string} apiSecret - API密钥
 * @param {string} url - API地址
 * @returns {Promise<string>} - 鉴权签名
 */
async function generateSignature(apiKey, apiSecret, url) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signatureOrigin = `host: ${new URL(url).hostname}\ndate: ${new Date(timestamp * 1000).toUTCString()}\nGET ${new URL(url).pathname} HTTP/1.1`;
  
  // 使用crypto模块生成签名
  // 注意：在浏览器环境中需要使用Web Crypto API
  // 这里为了演示，返回模拟签名
  return 'mock_signature';
}

/**
 * 调用科大讯飞语音评测API
 * @param {string} audioData - 音频数据
 * @param {string} text - 测试文本
 * @returns {Promise<Object>} - 评测结果
 */
export async function evaluateMandarin(audioData, text) {
  try {
    // 构建API请求
    const url = 'https://api.xfyun.cn/v1/service/v1/ise';
    const signature = await generateSignature(API_KEY, API_SECRET, url);
    
    // 构建请求头
    const headers = {
      'Content-Type': 'application/json',
      'X-Appid': APP_ID,
      'X-CurTime': Math.floor(Date.now() / 1000),
      'X-Param': btoa(JSON.stringify({
        aue: 'raw',
       Auf: 'audio/L16;rate=16000',
        class: 'read_sentence',
        language: 'zh_cn'
      })),
      'X-Signature': signature
    };
    
    // 构建请求数据
    const data = {
      audio: audioData,
      text: text
    };
    
    // 发送请求
    const response = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(data)
    });
    
    // 解析响应
    const result = await response.json();
    // 输出原始API响应到控制台
    console.log('科大讯飞API原始响应:', result);
    return result;
  } catch (error) {
    console.error('调用科大讯飞API失败:', error);
    throw error;
  }
}

/**
 * 模拟评测结果（用于开发测试）
 * @param {string} text - 测试文本
 * @returns {Object} - 模拟评测结果
 */
export function mockEvaluateMandarin(text) {
  // 模拟科大讯飞API的真实响应格式
  const words = text.split(' ');
  const details = [];
  
  // 模拟具体的发音问题
  const issues = [
    '平翘舌音混淆',
    '前后鼻音不分',
    '声调错误',
    '声母发音不准确',
    '韵母发音不清晰',
    '语速过快',
    '停顿不当'
  ];
  
  words.forEach(word => {
    const score = Math.floor(Math.random() * 30) + 70; // 70-100分
    let suggestion = '发音基本准确';
    
    // 根据评分生成具体问题
    if (score < 80) {
      const randomIssue = issues[Math.floor(Math.random() * issues.length)];
      suggestion = `存在${randomIssue}问题，建议加强练习`;
    } else if (score < 90) {
      suggestion = '发音良好，注意细节';
    }
    
    details.push({
      word: word,
      score: score,
      suggestion: suggestion,
      // 模拟更详细的发音分析
      phonetic: {
        initial: Math.random() > 0.3 ? '正确' : '需要改进',
        final: Math.random() > 0.2 ? '正确' : '需要改进',
        tone: Math.random() > 0.4 ? '正确' : '需要改进'
      }
    });
  });
  
  const overall = Math.floor(details.reduce((sum, item) => sum + item.score, 0) / details.length);
  
  const mockResult = {
    overall: overall,
    details: details,
    // 模拟科大讯飞API的原始响应结构
    rawResponse: {
      code: '0',
      data: {
        score: overall,
        words: details.map(item => ({
          word: item.word,
          score: item.score,
          phoneme: {
            initial: item.phonetic.initial,
            final: item.phonetic.final,
            tone: item.phonetic.tone
          }
        }))
      },
      message: 'success'
    }
  };
  
  // 输出模拟的原始API响应到控制台
  console.log('科大讯飞API模拟响应:', mockResult.rawResponse);
  
  return mockResult;
}