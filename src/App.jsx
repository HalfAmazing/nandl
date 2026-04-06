import React, { useState } from 'react';
import { evaluateMandarin, mockEvaluateMandarin } from './services/xunfei-api';

function App() {
  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleTextChange = (e) => {
    setText(e.target.value);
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
    <div className="container">
      <h1>普通话测试</h1>
      
      <div className="input-section">
        <label htmlFor="test-text">测试文本</label>
        <textarea
          id="test-text"
          value={text}
          onChange={handleTextChange}
          placeholder="请输入要测试的文本..."
        />
      </div>

      <div className="button-section">
        {!isRecording ? (
          <button 
            className="primary-button" 
            onClick={startRecording}
            disabled={!text.trim()}
          >
            开始测试
          </button>
        ) : (
          <button 
            className="primary-button"
            onClick={stopRecording}
          >
            停止录音
          </button>
        )}
        <button className="secondary-button" onClick={resetTest}>
          重置
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {isRecording && (
        <div className="loading">
          <div>正在录音...</div>
        </div>
      )}

      {isProcessing && (
        <div className="loading">
          <div>正在分析...</div>
        </div>
      )}

      {result && (
        <div className="result-section">
          <h2>测试结果</h2>
          <div className="result-item">
            <strong>总体评分：</strong>{result.overall}分
          </div>
          <h3>详细分析</h3>
          {result.details.map((item, index) => (
            <div key={index} className="result-item">
              <strong>词语：</strong>{item.word}<br />
              <strong>评分：</strong>{item.score}分<br />
              <strong>建议：</strong>{item.suggestion}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;