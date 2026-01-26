import { supabaseAdmin } from './supabase';

/**
 * Upload a file to Supabase Storage
 */
export async function uploadToStorage(
  path: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const { data, error } = await supabaseAdmin.storage
    .from('user-content')
    .upload(path, buffer, {
      contentType,
      upsert: true,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  // Get public URL
  const { data: urlData } = supabaseAdmin.storage
    .from('user-content')
    .getPublicUrl(path);

  return urlData.publicUrl;
}

/**
 * Delete a file from storage
 */
export async function deleteFromStorage(path: string): Promise<void> {
  const { error } = await supabaseAdmin.storage.from('user-content').remove([path]);

  if (error) {
    console.warn('Storage delete failed:', error.message);
  }
}

