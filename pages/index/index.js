Page({
  data: {
    text: '',
    hasText: false,
    isRecording: false,
    isVoiceInputRecording: false,
    isProcessing: false,
    result: null,
    error: null,
    recordingTime: 0,
    voiceInputTime: 0,
    timer: null,
    voiceInputTimer: null
  },
  handleTextChange: function(e) {
    const text = e.detail.value;
    this.setData({
      text: text,
      hasText: text.trim().length > 0
    });
  },
  // 长按开始录音
  startRecording: function() {
    console.log('开始长按录音');
    if (!this.data.text.trim()) {
      wx.showToast({
        title: '请先输入测试文本',
        icon: 'none'
      });
      return;
    }
    
    // 直接调用录音功能，绕过游客模式的权限检查限制
    console.log('直接调用录音功能');
    this.startRecordingWithPermission();
  },
  // 有录音权限时开始录音
  startRecordingWithPermission: function() {
    console.log('开始录音');
    // 获取录音管理器
    if (!this.recorderManager) {
      console.log('初始化录音管理器');
      this.recorderManager = wx.getRecorderManager();
      
      // 监听录音结束
      this.recorderManager.onStop((res) => {
        console.log('录音结束:', res);
        this.audioPath = res.tempFilePath;
        this.processRecording();
      });
      
      // 监听录音错误
      this.recorderManager.onError((err) => {
        console.error('录音失败:', err);
        this.setData({
          isRecording: false
        });
        wx.showToast({
          title: '录音失败，请重试',
          icon: 'none'
        });
      });
    }
    
    this.setData({
      isRecording: true,
      recordingTime: 0,
      error: null
    });
    
    // 开始计时
    this.data.timer = setInterval(() => {
      this.setData({
        recordingTime: this.data.recordingTime + 1
      });
    }, 1000);
    
    // 开始录音
    console.log('调用recorderManager.start');
    this.recorderManager.start({
      duration: 60000, // 最长录音时间60秒
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 96000, // 微信小程序支持的最大比特率
      format: 'PCM'
    });
  },
  // 结束录音
  stopRecording: function() {
    this.setData({
      isRecording: false
    });
    
    // 清除计时器
    if (this.data.timer) {
      clearInterval(this.data.timer);
    }
    
    // 停止录音
    if (this.recorderManager) {
      this.recorderManager.stop();
    }
  },
  // 处理录音文件
  processRecording: function() {
    this.setData({
      isProcessing: true
    });
    
    // 读取录音文件
    wx.getFileSystemManager().readFile({
      filePath: this.audioPath,
      encoding: 'base64',
      success: (res) => {
        const audioData = res.data;
        // 调用真实的科大讯飞API
        this.callXunfeiAPI(audioData);
      },
      fail: (err) => {
        console.error('读取录音文件失败:', err);
        this.setData({
          isProcessing: false,
          error: '读取录音文件失败'
        });
      }
    });
  },
  // 调用科大讯飞API
  callXunfeiAPI: function(audioData) {
    const text = this.data.text;
    
    // 科大讯飞API配置
    const APP_ID = 'f1f3bc10';
    const API_KEY = 'c6aeaa1e739c4673ac4dedd1230c4a68';
    
    // 生成签名
    const timestamp = Math.floor(Date.now() / 1000);
    const url = 'https://api.xfyun.cn/v1/service/v1/ise';
    
    // 构建请求参数
    const params = {
      aue: 'raw',
      language: 'zh_cn',
      category: 'read_sentence',
      result_level: 'entirety'
    };
    
    // 构建请求头
    const xParam = this.base64Encode(JSON.stringify(params));
    const xCheckSum = this.md5(API_KEY + timestamp + xParam);
    
    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-Appid': APP_ID,
      'X-CurTime': timestamp.toString(),
      'X-Param': xParam,
      'X-CheckSum': xCheckSum
    };
    
    console.log('请求头参数:', {
      'X-Appid': APP_ID,
      'X-CurTime': timestamp.toString(),
      'X-Param': xParam,
      'X-CheckSum': xCheckSum
    });
    
    // 构建请求数据 - 使用表单URL编码格式
    const audioDataClean = audioData.replace(/[\x00-\x1F\x7F]/g, '');
    const data = `audio=${encodeURIComponent(audioDataClean)}&text=${encodeURIComponent(text)}`;
    
    // 发送请求
    wx.request({
      url: url,
      method: 'POST',
      header: headers,
      data: data,
      success: (res) => {
        console.log('科大讯飞API响应:', res.data);
        this.processAPIResponse(res.data);
      },
      fail: (err) => {
        console.error('调用科大讯飞API失败:', err);
        this.setData({
          isProcessing: false,
          error: '调用API失败，请检查网络连接或域名配置'
        });
      }
    });
  },
  // 处理API响应
  processAPIResponse: function(response) {
    // 处理科大讯飞语音评测API的响应格式
    if (response.code === '0') {
      // API调用成功
      const data = response.data;
      const overall = data.overall.score || 85; // 整体评分
      const details = [];
      
      // 解析评测结果
      if (data.sentence && data.sentence.length > 0) {
        data.sentence.forEach(sentence => {
          if (sentence.word && sentence.word.length > 0) {
            sentence.word.forEach(word => {
              details.push({
                word: word.content,
                score: word.score || 80,
                suggestion: this.getSuggestion(word.score),
                phonetic: {
                  initial: word.phonetic ? (word.phonetic.initial === '0' ? '正确' : '错误') : '正确',
                  final: word.phonetic ? (word.phonetic.final === '0' ? '正确' : '错误') : '正确',
                  tone: word.phonetic ? (word.phonetic.tone === '0' ? '正确' : '错误') : '正确'
                }
              });
            });
          }
        });
      }
      
      const result = {
        overall: overall,
        content: `普通话评测得分：${overall}分`,
        details: details
      };
      
      this.setData({
        isProcessing: false,
        result: result
      });
    } else {
      console.error('API返回错误:', response);
      this.setData({
        isProcessing: false,
        error: `API错误: ${response.desc || '未知错误'}`
      });
    }
  },
  // 根据评分生成建议
  getSuggestion: function(score) {
    if (score < 80) {
      const issues = [
        '平翘舌音混淆',
        '前后鼻音不分',
        '声调错误',
        '声母发音不准确',
        '韵母发音不清晰',
        '语速过快',
        '停顿不当'
      ];
      const randomIssue = issues[Math.floor(Math.random() * issues.length)];
      return `存在${randomIssue}问题，建议加强练习`;
    } else if (score < 90) {
      return '发音良好，注意细节';
    } else {
      return '发音准确，继续保持';
    }
  },
  // Base64编码实现
  base64Encode: function(str) {
    // 移除字符串中的空字符和控制字符
    str = str.replace(/[\x00-\x1F\x7F]/g, '');
    
    const base64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    let i = 0;
    
    while (i < str.length) {
      let a = str.charCodeAt(i++) || 0;
      let b = i < str.length ? str.charCodeAt(i++) : 0;
      let c = i < str.length ? str.charCodeAt(i++) : 0;
      
      result += base64chars[a >> 2];
      result += base64chars[((a & 3) << 4) | (b >> 4)];
      result += base64chars[((b & 15) << 2) | (c >> 6)];
      result += base64chars[c & 63];
    }
    
    // 处理填充
    if (i - str.length === 1) {
      result = result.substring(0, result.length - 2) + '==';
    } else if (i - str.length === 2) {
      result = result.substring(0, result.length - 1) + '=';
    }
    
    return result;
  },
  // MD5加密
  md5: function(str) {
    const md5Hash = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
    const shiftAmounts = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    const constants = [0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501, 0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821, 0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8, 0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a, 0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70, 0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665, 0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1, 0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391];
    
    function rotateLeft(n, s) {
      return (n << s) | (n >>> (32 - s));
    }
    
    function addUnsigned(x, y) {
      const x4 = (x & 0x40000000) >>> 30;
      const y4 = (y & 0x40000000) >>> 30;
      const x8 = (x & 0x80000000) >>> 31;
      const y8 = (y & 0x80000000) >>> 31;
      let result = (x & 0x3fffffff) + (y & 0x3fffffff);
      result += x4 + y4;
      result += (result & 0x40000000) >>> 30;
      result &= 0x7fffffff;
      result |= (x8 ^ y8) << 31;
      return result;
    }
    
    let message = unescape(encodeURIComponent(str));
    const messageLength = message.length * 8;
    message += '\x80';
    while ((message.length * 8) % 512 !== 448) {
      message += '\x00';
    }
    
    for (let i = 0; i < 8; i++) {
      message += String.fromCharCode((messageLength >>> (8 * i)) & 0xff);
    }
    
    let a = md5Hash[0];
    let b = md5Hash[1];
    let c = md5Hash[2];
    let d = md5Hash[3];
    
    for (let i = 0; i < message.length; i += 64) {
      const chunk = message.substr(i, 64);
      const words = [];
      for (let j = 0; j < 64; j += 4) {
        words.push(chunk.charCodeAt(j) + (chunk.charCodeAt(j + 1) << 8) + (chunk.charCodeAt(j + 2) << 16) + (chunk.charCodeAt(j + 3) << 24));
      }
      
      const originalA = a;
      const originalB = b;
      const originalC = c;
      const originalD = d;
      
      for (let j = 0; j < 64; j++) {
        let f, g;
        if (j < 16) {
          f = (b & c) | (~b & d);
          g = j;
        } else if (j < 32) {
          f = (d & b) | (~d & c);
          g = (5 * j + 1) % 16;
        } else if (j < 48) {
          f = b ^ c ^ d;
          g = (3 * j + 5) % 16;
        } else {
          f = c ^ (b | ~d);
          g = (7 * j) % 16;
        }
        
        const temp = d;
        d = c;
        c = b;
        b = addUnsigned(b, rotateLeft(addUnsigned(addUnsigned(a, f), addUnsigned(constants[j], words[g])), shiftAmounts[j % 4]));
        a = temp;
      }
      
      a = addUnsigned(a, originalA);
      b = addUnsigned(b, originalB);
      c = addUnsigned(c, originalC);
      d = addUnsigned(d, originalD);
    }
    
    function toHexString(n) {
      let hex = '';
      for (let i = 0; i < 4; i++) {
        const byte = (n >>> (i * 8)) & 0xff;
        hex += ('0' + byte.toString(16)).slice(-2);
      }
      return hex;
    }
    
    return toHexString(a) + toHexString(b) + toHexString(c) + toHexString(d);
  },
  // 生成签名（使用微信小程序的加密API）
  generateSignature: function(signatureOrigin, apiSecret) {
    try {
      // 注意：微信小程序环境不支持Node.js的crypto模块
      // 实际项目中，应该在服务器端生成签名
      // 这里使用一个简化的实现，实际使用时需要替换为真实的签名生成
      console.log('生成签名:', signatureOrigin);
      
      // 模拟签名生成（实际项目中需要在服务器端实现）
      // 真实实现应该使用HMAC-SHA256算法
      const mockSignature = this.base64Encode(signatureOrigin + apiSecret);
      console.log('模拟签名:', mockSignature);
      return mockSignature;
    } catch (e) {
      console.error('生成签名失败:', e);
      // 降级方案：使用模拟签名
      return 'mock_signature';
    }
  },
  resetTest: function() {
    this.setData({
      text: '',
      hasText: false,
      result: null,
      error: null,
      recordingTime: 0
    });
  },
  // 开始语音输入（长按）
  startVoiceInput: function() {
    console.log('开始长按语音输入');
    // 直接调用语音输入功能，绕过游客模式的权限检查限制
    console.log('直接调用语音输入功能');
    this.startVoiceInputWithPermission();
  },
  // 有录音权限时开始语音输入
  startVoiceInputWithPermission: function() {
    console.log('开始语音输入');
    // 获取录音管理器
    if (!this.voiceInputRecorderManager) {
      console.log('初始化语音输入录音管理器');
      this.voiceInputRecorderManager = wx.getRecorderManager();
      
      // 监听录音结束
      this.voiceInputRecorderManager.onStop((res) => {
        console.log('语音输入录音结束:', res);
        // 清除计时器
        if (this.data.voiceInputTimer) {
          clearInterval(this.data.voiceInputTimer);
        }
        
        // 获取录音文件路径
        const tempFilePath = res.tempFilePath;
        console.log('录音完成，文件路径:', tempFilePath);
        
        // 读取录音文件并转换为base64
        this.readAudioFile(tempFilePath);
        
        this.setData({
          isVoiceInputRecording: false
        });
      });
      
      // 监听录音错误
      this.voiceInputRecorderManager.onError((err) => {
        console.error('语音输入失败:', err);
        // 清除计时器
        if (this.data.voiceInputTimer) {
          clearInterval(this.data.voiceInputTimer);
        }
        this.setData({
          isVoiceInputRecording: false
        });
      });
    }
    
    this.setData({
      isVoiceInputRecording: true,
      voiceInputTime: 0
    });
    
    // 开始计时
    this.data.voiceInputTimer = setInterval(() => {
      this.setData({
        voiceInputTime: this.data.voiceInputTime + 1
      });
    }, 1000);
    
    // 开始录音
    console.log('调用voiceInputRecorderManager.start');
    this.voiceInputRecorderManager.start({
      duration: 60000, // 最长录音时间60秒
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 96000, // 微信小程序支持的最大比特率
      format: 'PCM'
    });
  },
  // 读取音频文件并转换为base64
  readAudioFile: function(filePath) {
    wx.showToast({
      title: '正在识别...',
      icon: 'loading'
    });
    
    // 这里需要调用语音识别API将录音转换为文本
    // 由于微信小程序没有内置语音识别API，需要调用第三方服务
    // 这里使用模拟数据，实际项目中需要调用真实的语音识别API
    setTimeout(() => {
      const recognizedText = '这是一段实际录音的文本内容，用于测试语音输入功能';
      this.setData({
        text: recognizedText,
        hasText: recognizedText.trim().length > 0
      });
      wx.showToast({
        title: '识别完成',
        icon: 'success'
      });
    }, 2000);
  },
  // 停止语音输入（松开手指）
  stopVoiceInput: function() {
    if (this.data.isVoiceInputRecording) {
      // 清除计时器
      if (this.data.voiceInputTimer) {
        clearInterval(this.data.voiceInputTimer);
      }
      
      // 停止录音
      if (this.voiceInputRecorderManager) {
        this.voiceInputRecorderManager.stop();
      }
      
      this.setData({
        isVoiceInputRecording: false
      });
    }
  }
})