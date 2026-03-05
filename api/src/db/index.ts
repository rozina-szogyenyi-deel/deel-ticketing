// Re-export everything from the JSON file store so routes can import from '../db'
export {
  getAll,
  getById,
  findOne,
  findMany,
  insertOne,
  updateOne,
  updateWhere,
  initCollections,
} from './store';
