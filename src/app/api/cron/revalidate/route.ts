import { revalidatePath, revalidateTag } from 'next/cache';
import { refreshCache } from '../../../lib/cronRefresh';

export function POST(request: Request) {
  return refreshCache(request, { revalidatePath, revalidateTag });
}
