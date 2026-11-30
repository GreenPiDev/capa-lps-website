import { errorCode } from './adminApi';
import { ImagePrepareError } from './prepareImage';

/** Panel işlemlerindeki hatanın `admin` çeviri anahtarı. */
export function errorKey(error: unknown) {
  if (error instanceof ImagePrepareError) {
    return error.reason === 'tooLarge' ? 'errors.tooLarge' : 'errors.unreadable';
  }
  switch (errorCode(error)) {
    case 'storage_not_configured':
      return 'errors.storageNotConfigured';
    case 'stats_not_configured':
      return 'errors.statsNotConfigured';
    case 'unauthorized':
      return 'errors.sessionExpired';
    case 'upload_incomplete':
      return 'errors.uploadIncomplete';
    case 'not_found':
      return 'errors.notFound';
    case 'invalid_request':
      return 'errors.invalid';
    default:
      return 'errors.unknown';
  }
}
