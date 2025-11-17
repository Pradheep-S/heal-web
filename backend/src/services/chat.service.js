import OpenAI from 'openai';
import { ChatDocument } from '../models/ChatDocument.js';
import { Vector } from '../models/Vector.js';
import { logger } from '../utils/logger.js';
import { AppError } from '../middleware/errorHandler.js';
import pdfParse from 'pdf-parse';
import fs from 'fs';

// Initialize OpenAI client
const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

/**
 * Process uploaded documents and extract content
 */
export const processDocument = async (file, userId) => {
  try {
    let content = '';
    
    // Extract content based on file type
    if (file.mimetype === 'application/pdf') {
      const fileBuffer = fs.readFileSync(file.path);
      const data = await pdfParse(fileBuffer);
      content = data.text;
    } else if (file.mimetype === 'text/plain' || 
               file.mimetype === 'application/msword' || 
               file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      content = fs.readFileSync(file.path, 'utf8');
    } else {
      throw new AppError('Unsupported file type', 400, 'UNSUPPORTED_FILE_TYPE');
    }

    // Clean up uploaded file
    fs.unlinkSync(file.path);

    // Save document to database
    const document = new ChatDocument({
      filename: file.originalname,
      content,
      mimeType: file.mimetype,
      size: file.size,
      uploadedBy: userId,
      metadata: {
        originalName: file.originalname,
        encoding: file.encoding,
        uploadDate: new Date()
      }
    });

    await document.save();

    // Generate embeddings if OpenAI is available
    if (openai && content.trim()) {
      await generateEmbeddings(document._id, content);
    }

    logger.info(`Document processed successfully: ${file.originalname}`);
    return document;

  } catch (error) {
    // Clean up file on error
    if (file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    
    logger.error('Document processing error:', error);
    throw error instanceof AppError ? error : new AppError('Failed to process document', 500, 'DOCUMENT_PROCESSING_ERROR');
  }
};

/**
 * Generate embeddings for document content
 */
export const generateEmbeddings = async (documentId, content) => {
  try {
    if (!openai) {
      logger.warn('OpenAI API key not configured, skipping embedding generation');
      return;
    }

    // Split content into chunks (OpenAI has token limits)
    const chunks = splitTextIntoChunks(content, 1000);
    
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      
      // Generate embedding for chunk
      const response = await openai.embeddings.create({
        model: 'text-embedding-ada-002',
        input: chunk,
      });

      const embedding = response.data[0].embedding;

      // Save vector to database
      const vector = new Vector({
        documentId,
        content: chunk,
        embedding,
        chunkIndex: i,
        metadata: {
          chunkSize: chunk.length,
          totalChunks: chunks.length,
          model: 'text-embedding-ada-002'
        }
      });

      await vector.save();
    }

    logger.info(`Generated embeddings for document ${documentId}: ${chunks.length} chunks`);

  } catch (error) {
    logger.error('Embedding generation error:', error);
    // Don't throw error here as document is already saved
  }
};

/**
 * Split text into manageable chunks
 */
const splitTextIntoChunks = (text, maxChunkSize = 1000) => {
  const chunks = [];
  const sentences = text.split(/[.!?]+/);
  let currentChunk = '';

  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim();
    if (!trimmedSentence) continue;

    if (currentChunk.length + trimmedSentence.length + 1 <= maxChunkSize) {
      currentChunk += (currentChunk ? '. ' : '') + trimmedSentence;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk + '.');
      }
      currentChunk = trimmedSentence;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk + '.');
  }

  return chunks;
};

/**
 * Find similar content using vector similarity
 */
export const findSimilarContent = async (query, limit = 5) => {
  try {
    if (!openai) {
      logger.warn('OpenAI API key not configured, returning empty results for similarity search');
      return [];
    }

    // Generate embedding for query
    const response = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: query,
    });

    const queryEmbedding = response.data[0].embedding;

    // Find similar vectors using MongoDB aggregation
    // Note: This is a simplified similarity search
    // For production, consider using a dedicated vector database like Pinecone or Weaviate
    const vectors = await Vector.aggregate([
      {
        $addFields: {
          // Simple cosine similarity approximation
          // In production, use proper vector similarity calculations
          score: {
            $reduce: {
              input: { $range: [0, { $size: '$embedding' }] },
              initialValue: 0,
              in: {
                $add: [
                  '$$value',
                  {
                    $multiply: [
                      { $arrayElemAt: ['$embedding', '$$this'] },
                      { $arrayElemAt: [queryEmbedding, '$$this'] }
                    ]
                  }
                ]
              }
            }
          }
        }
      },
      { $sort: { score: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'chatdocuments',
          localField: 'documentId',
          foreignField: '_id',
          as: 'document'
        }
      }
    ]);

    return vectors;

  } catch (error) {
    logger.error('Similarity search error:', error);
    return [];
  }
};

/**
 * Generate AI chat response
 */
export const generateChatResponse = async (message, userId, context = []) => {
  try {
    if (!openai) {
      return {
        message: "I'm sorry, but the AI chat service is currently unavailable. Please check with your administrator about OpenAI API configuration.",
        isAI: true,
        timestamp: new Date()
      };
    }

    // Find relevant context from uploaded documents
    const similarContent = await findSimilarContent(message, 3);
    
    // Build context from similar content
    let contextText = '';
    if (similarContent.length > 0) {
      contextText = '\n\nRelevant context from uploaded documents:\n' + 
                   similarContent.map(v => v.content).join('\n\n');
    }

    // Build conversation history
    const conversationHistory = context.map(msg => ({
      role: msg.isAI ? 'assistant' : 'user',
      content: msg.message
    }));

    // Add system prompt
    const systemPrompt = `You are a helpful AI assistant for the HEAL (Health Entry And Analytics Link) system - a healthcare data management platform. 
    
You help users with:
- Understanding healthcare performance metrics and KPIs
- Interpreting facility data and reports
- Providing insights about health system performance
- Answering questions about the HEAL platform functionality
- General healthcare administration guidance

Keep your responses professional, accurate, and helpful. If you're unsure about specific data or calculations, recommend consulting the relevant reports or administrators.

${contextText}`;

    // Generate response
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.slice(-10), // Keep last 10 messages for context
        { role: 'user', content: message }
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    const aiMessage = response.choices[0].message.content.trim();

    logger.info(`AI chat response generated for user ${userId}`);
    
    return {
      message: aiMessage,
      isAI: true,
      timestamp: new Date(),
      metadata: {
        model: 'gpt-3.5-turbo',
        contextUsed: similarContent.length > 0,
        tokensUsed: response.usage?.total_tokens || 0
      }
    };

  } catch (error) {
    logger.error('Chat response generation error:', error);
    
    return {
      message: "I apologize, but I'm experiencing technical difficulties right now. Please try again later or contact support if the issue persists.",
      isAI: true,
      timestamp: new Date(),
      error: true
    };
  }
};

/**
 * Get chat history for a user
 */
export const getChatHistory = async (userId, limit = 50) => {
  try {
    // In a real implementation, you'd store chat messages in a separate collection
    // For now, return a placeholder
    return [];
  } catch (error) {
    logger.error('Error retrieving chat history:', error);
    throw new AppError('Failed to retrieve chat history', 500, 'CHAT_HISTORY_ERROR');
  }
};

/**
 * Delete document and its associated vectors
 */
export const deleteDocument = async (documentId, userId) => {
  try {
    const document = await ChatDocument.findOne({ 
      _id: documentId, 
      uploadedBy: userId 
    });

    if (!document) {
      throw new AppError('Document not found', 404, 'DOCUMENT_NOT_FOUND');
    }

    // Delete associated vectors
    await Vector.deleteMany({ documentId });

    // Delete document
    await ChatDocument.findByIdAndDelete(documentId);

    logger.info(`Document deleted: ${documentId}`);
    return { message: 'Document deleted successfully' };

  } catch (error) {
    logger.error('Document deletion error:', error);
    throw error instanceof AppError ? error : new AppError('Failed to delete document', 500, 'DOCUMENT_DELETION_ERROR');
  }
};

export default {
  processDocument,
  generateEmbeddings,
  findSimilarContent,
  generateChatResponse,
  getChatHistory,
  deleteDocument
};