import React, { useState, useRef } from 'react';
import { Send, Upload, File, X, MessageSquare, Bot, User, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';

const Chat = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hello! I'm your HEAL AI assistant. I can help you with healthcare data analysis, interpret reports, and answer questions about the system. How can I assist you today?",
      isAI: true,
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      isAI: false,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const aiResponse = generateAIResponse(inputMessage);
      const aiMessage = {
        id: Date.now() + 1,
        text: aiResponse,
        isAI: true,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, aiMessage]);
      setIsTyping(false);
    }, 1000 + Math.random() * 2000);
  };

  const generateAIResponse = (input) => {
    const lowerInput = input.toLowerCase();
    
    if (lowerInput.includes('facility') || lowerInput.includes('hospital')) {
      return "Based on the data in your system, I can see you have several facilities performing well. The District Hospital is showing the highest occupancy rates at 78%, while Patient satisfaction scores are averaging 4.1/5 across all facilities. Would you like me to analyze any specific metrics?";
    }
    
    if (lowerInput.includes('report') || lowerInput.includes('analysis')) {
      return "I can help you interpret various reports. Your latest monthly report shows a 5.2% increase in OPD patients. The KPI dashboard indicates bed occupancy is at 78% (target: 80%), and institutional delivery rates are at 89.3%. Which specific metrics would you like me to explain in detail?";
    }
    
    if (lowerInput.includes('performance') || lowerInput.includes('kpi')) {
      return "Your overall system performance score is 82.5%. Key strengths include high vaccination coverage (2000+ this month) and good patient satisfaction. Areas for improvement include bed occupancy rates and staff availability. Would you like recommendations for improvement?";
    }
    
    if (lowerInput.includes('budget') || lowerInput.includes('cost')) {
      return "Budget utilization across facilities is currently at 85.2%. This is within optimal range. The largest expenses are staff salaries (60%) and medical supplies (25%). Equipment maintenance accounts for 15%. Need specific budget analysis for any facility?";
    }
    
    if (lowerInput.includes('patient') || lowerInput.includes('satisfaction')) {
      return "Patient satisfaction is averaging 4.1/5 across all facilities. Common positive feedback includes staff courtesy and treatment quality. Areas mentioned for improvement are waiting times and facility cleanliness. The District Hospital scores highest at 4.2/5.";
    }
    
    return "I understand you're asking about healthcare management. I can help analyze performance data, explain reports, provide insights on facility metrics, patient outcomes, and system efficiency. Could you please be more specific about what information you need?";
  };

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    const validFiles = files.filter(file => {
      const validTypes = ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      return validTypes.includes(file.type) && file.size <= 10 * 1024 * 1024; // 10MB limit
    });

    const newFiles = validFiles.map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      file: file
    }));

    setUploadedFiles(prev => [...prev, ...newFiles]);

    // Add system message about file upload
    const uploadMessage = {
      id: Date.now(),
      text: `Uploaded ${newFiles.length} document(s). I can now answer questions based on this content.`,
      isAI: true,
      timestamp: new Date(),
      isSystemMessage: true
    };
    setMessages(prev => [...prev, uploadMessage]);
  };

  const removeFile = (fileId) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const quickQuestions = [
    "What's our overall performance this month?",
    "Show me patient satisfaction trends",
    "Which facilities need attention?",
    "Analyze bed occupancy rates",
    "Compare district performance"
  ];

  return (
    <div className="h-[calc(100vh-12rem)] flex flex-col bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
            <Bot className="w-6 h-6 text-primary-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">HEAL AI Assistant</h2>
            <p className="text-sm text-gray-600">Healthcare Data Analysis & Support</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf,.txt,.doc,.docx"
            multiple
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-outline"
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload Docs
          </button>
        </div>
      </div>

      {/* Uploaded Files */}
      {uploadedFiles.length > 0 && (
        <div className="p-3 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center space-x-2 mb-2">
            <File className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Uploaded Documents</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {uploadedFiles.map(file => (
              <div key={file.id} className="flex items-center space-x-2 bg-white px-3 py-1 rounded border">
                <File className="w-4 h-4 text-blue-500" />
                <span className="text-sm text-gray-700">{file.name}</span>
                <span className="text-xs text-gray-500">({formatFileSize(file.size)})</span>
                <button
                  onClick={() => removeFile(file.id)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex items-start space-x-3 ${
              message.isAI ? 'justify-start' : 'justify-end'
            }`}
          >
            {message.isAI && (
              <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="w-5 h-5 text-primary-600" />
              </div>
            )}
            
            <div className={`max-w-[70%] ${message.isAI ? 'order-2' : 'order-1'}`}>
              <div
                className={`p-3 rounded-lg ${
                  message.isAI
                    ? message.isSystemMessage 
                      ? 'bg-yellow-50 border border-yellow-200 text-yellow-800'
                      : 'bg-gray-100 text-gray-900'
                    : 'bg-primary-600 text-white'
                }`}
              >
                <p className="text-sm">{message.text}</p>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {formatTime(message.timestamp)}
              </p>
            </div>

            {!message.isAI && (
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5 text-gray-600" />
              </div>
            )}
          </div>
        ))}

        {isTyping && (
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
              <Bot className="w-5 h-5 text-primary-600" />
            </div>
            <div className="bg-gray-100 p-3 rounded-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Questions */}
      {messages.length <= 1 && (
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <p className="text-sm text-gray-600 mb-3">Try asking me about:</p>
          <div className="flex flex-wrap gap-2">
            {quickQuestions.map((question, index) => (
              <button
                key={index}
                onClick={() => setInputMessage(question)}
                className="text-sm px-3 py-1 bg-white border border-gray-200 rounded-full hover:bg-gray-50 text-gray-700"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="flex-1">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Ask me about healthcare data, reports, or system performance..."
              className="w-full resize-none border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              rows={2}
            />
          </div>
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isTyping}
            className="btn-primary p-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <div className="flex items-center justify-between mt-2">
          <p className="text-xs text-gray-500">
            Upload documents to get more specific insights about your data
          </p>
          <p className="text-xs text-gray-500">
            Press Enter to send, Shift + Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
};

export default Chat;