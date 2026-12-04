import { handleApiRequest } from '../server/api.js';

// Vercel Function giriş noktası. `vercel.json` tüm `/catalog/*` yollarını buraya yönlendirir, istek adresi özgün
// yolu korur. Asıl mantık `server/catalog.ts` içindedir.
export default {
  fetch(request: Request): Promise<Response> {
    return handleApiRequest(request);
  },
};
