import { Collection, ObjectId, Filter, Document as MongoDocument } from 'mongodb';
import MongoDBService from '@/lib/mongodb';
import { DocumentMongo, CreateDocumentInput, DocumentSearchQuery } from '@/types/database';

interface DocumentInternal extends MongoDocument {
  projectId: number;
  title: string;
  content: string;
  tags: string[];
  uploadedBy: number;
  uploadedAt: Date;
  updatedAt: Date;
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    originalName?: string;
  };
}

class DocumentService {
  private mongoService: MongoDBService;

  constructor() {
    this.mongoService = MongoDBService.getInstance();
  }

  private async getCollection(): Promise<Collection<DocumentInternal>> {
    return await this.mongoService.getCollection<DocumentInternal>('documents');
  }

  async createDocument(documentData: CreateDocumentInput): Promise<DocumentMongo> {
    const collection = await this.getCollection();
    
    const document: Omit<DocumentInternal, '_id'> = {
      ...documentData,
      uploadedAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(document as DocumentInternal);
    
    const createdDocument = await collection.findOne({ _id: result.insertedId });
    if (!createdDocument) {
      throw new Error('Failed to create document');
    }

    return {
      ...createdDocument,
      _id: createdDocument._id.toString(),
    };
  }

  async getDocumentById(id: string): Promise<DocumentMongo | null> {
    try {
      const collection = await this.getCollection();
      const document = await collection.findOne({ _id: new ObjectId(id) });
      
      if (!document) return null;

      return {
        ...document,
        _id: document._id.toString(),
      };
    } catch (error) {
      console.error('Error getting document by ID:', error);
      return null;
    }
  }

  async searchDocuments(query: DocumentSearchQuery, limit: number = 50, skip: number = 0): Promise<DocumentMongo[]> {
    const collection = await this.getCollection();
    
    const filter: Filter<DocumentInternal> = {};

    if (query.projectId) {
      filter.projectId = query.projectId;
    }

    if (query.tags && query.tags.length > 0) {
      filter.tags = { $in: query.tags };
    }

    if (query.textSearch) {
      filter.$or = [
        { title: { $regex: query.textSearch, $options: 'i' } },
        { content: { $regex: query.textSearch, $options: 'i' } },
        { tags: { $elemMatch: { $regex: query.textSearch, $options: 'i' } } }
      ];
    }

    if (query.uploadedBy) {
      filter.uploadedBy = query.uploadedBy;
    }

    if (query.dateFrom || query.dateTo) {
      filter.uploadedAt = {};
      if (query.dateFrom) {
        filter.uploadedAt.$gte = query.dateFrom;
      }
      if (query.dateTo) {
        filter.uploadedAt.$lte = query.dateTo;
      }
    }

    const documents = await collection
      .find(filter)
      .sort({ uploadedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    return documents.map(doc => ({
      ...doc,
      _id: doc._id.toString(),
    }));
  }

  async getDocumentsByProject(projectId: number): Promise<DocumentMongo[]> {
    return await this.searchDocuments({ projectId });
  }

  async updateDocument(id: string, updateData: Partial<CreateDocumentInput>): Promise<DocumentMongo | null> {
    try {
      const collection = await this.getCollection();
      
      const updateDoc = {
        ...updateData,
        updatedAt: new Date(),
      };

      const result = await collection.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: updateDoc },
        { returnDocument: 'after' }
      );

      if (!result) return null;

      return {
        ...result,
        _id: result._id.toString(),
      };
    } catch (error) {
      console.error('Error updating document:', error);
      return null;
    }
  }

  async deleteDocument(id: string): Promise<boolean> {
    try {
      const collection = await this.getCollection();
      const result = await collection.deleteOne({ _id: new ObjectId(id) });
      return result.deletedCount > 0;
    } catch (error) {
      console.error('Error deleting document:', error);
      return false;
    }
  }

  async getDocumentsByTags(tags: string[]): Promise<DocumentMongo[]> {
    return await this.searchDocuments({ tags });
  }

  async getDocumentsCount(query: DocumentSearchQuery): Promise<number> {
    const collection = await this.getCollection();
    
    const filter: Filter<DocumentInternal> = {};

    if (query.projectId) {
      filter.projectId = query.projectId;
    }

    if (query.tags && query.tags.length > 0) {
      filter.tags = { $in: query.tags };
    }

    if (query.textSearch) {
      filter.$or = [
        { title: { $regex: query.textSearch, $options: 'i' } },
        { content: { $regex: query.textSearch, $options: 'i' } }
      ];
    }

    return await collection.countDocuments(filter);
  }

  async getDocumentCountByProject(projectIds: number[]): Promise<{ projectId: number; count: number }[]> {
    const collection = await this.getCollection();
    
    const pipeline = [
      {
        $match: {
          projectId: { $in: projectIds }
        }
      },
      {
        $group: {
          _id: '$projectId',
          count: { $sum: 1 }
        }
      }
    ];

    const result = await collection.aggregate(pipeline).toArray();
    return result.map(item => ({
      projectId: item._id,
      count: item.count
    }));
  }

  async createIndexes(): Promise<void> {
    const collection = await this.getCollection();
    
    await collection.createIndex({ projectId: 1 });
    await collection.createIndex({ tags: 1 });
    await collection.createIndex({ uploadedAt: -1 });
    await collection.createIndex({ uploadedBy: 1 });
    await collection.createIndex({ title: 'text', content: 'text' });
  }

  async testConnection(): Promise<boolean> {
    return await this.mongoService.testConnection();
  }
}

export default DocumentService;
