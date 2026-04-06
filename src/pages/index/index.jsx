import React, { useState } from 'react';
import { View, Text, Textarea, Button, Loading } from '@tarojs/components';
import { evaluateMandarin, mockEvaluateMandarin } from '../../services/xunfei-api';
import './index.css';

function Index() {
  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleTextChange = (e) => {
    setText(e.detail.value);
  };

  const startRecording = () => {
    if (!text.trim()) {
      setError('请先输入测试文本');
      return;
    }
    setIsRecording(true);
    setError(null);
    // 模拟录音过程
    setTimeout(() => {
      setIsRecording(false);
      processRecording();
    }, 5000);
  };

  const stopRecording = () => {
    setIsRecording(false);
    processRecording();
  };

  const processRecording = async () => {
    setIsProcessing(true);
    try {
      // 模拟音频数据
      const audioData = 'mock_audio_data';
      // 调用科大讯飞API（使用模拟数据进行开发测试）
      const result = mockEvaluateMandarin(text);
      // 实际项目中使用真实API调用
      // const result = await evaluateMandarin(audioData, text);
      setIsProcessing(false);
      setResult(result);
    } catch (error) {
      setIsProcessing(false);
      setError('评测失败，请重试');
      console.error('评测失败:', error);
    }
  };

  const resetTest = () => {
    setText('');
    setResult(null);
    setError(null);
  };

  return (
    <View className="container">
      <Text className="title">普通话测试</Text>
      
      <View className="input-section">
        <Text className="label">测试文本</Text>
        <Textarea
          value={text}
          onChange={handleTextChange}
          placeholder="请输入要测试的文本..."
          className="textarea"
        />
      </View>

      <View className="button-section">
        {!isRecording ? (
          <Button 
            className="primary-button" 
            onClick={startRecording}
            disabled={!text.trim()}
          >
            开始测试
          </Button>
        ) : (
          <Button 
            className="primary-button"
            onClick={stopRecording}
          >
            停止录音
          </Button>
        )}
        <Button className="secondary-button" onClick={resetTest}>
          重置
        </Button>
      </View>

      {error && <Text className="error">{error}</Text>}

      {isRecording && (
        <View className="loading">
          <Text>正在录音...</Text>
        </View>
      )}

      {isProcessing && (
        <View className="loading">
          <Text>正在分析...</Text>
        </View>
      )}

      {result && (
        <View className="result-section">
          <Text className="result-title">测试结果</Text>
          <View className="result-item">
            <Text><Text className="strong">总体评分：</Text>{result.overall}分</Text>
          </View>
          <Text className="result-title">详细分析</Text>
          {result.details.map((item, index) => (
            <View key={index} className="result-item">
              <Text><Text className="strong">词语：</Text>{item.word}</Text>
              <Text><Text className="strong">评分：</Text>{item.score}分</Text>
              <Text><Text className="strong">建议：</Text>{item.suggestion}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export default Index;