import { supabase } from './supabaseClient';

/**
 * Resolves a Musdus document URI to a valid public URL.
 * Supports:
 * - Full URLs (http/https) - returns as-is
 * - Data URIs (data:application/pdf...) - returns as-is
 * - Supabase storage paths - converts to public URL using 'surat-pdf' bucket
 *
 * @param {string|null|undefined} uri - The URI/path to resolve
 * @returns {string|null} - Public URL or null if invalid
 */
export function resolveMusdusDocumentUrl(uri) {
  if (!uri) return null;

  // Already a full URL or data URI - return as-is
  if (uri.startsWith('http://') || uri.startsWith('https://') || uri.startsWith('data:')) {
    return uri;
  }

  // Clean Supabase storage path
  let cleanPath = uri;

  // Validate path is not empty
  if (!cleanPath || cleanPath === '') return null;

  try {
    const { data } = supabase.storage.from('surat-pdf').getPublicUrl(cleanPath);
    return data.publicUrl;
  } catch (error) {
    console.error('Error resolving Musdus document URL:', error);
    return null;
  }
}

/**
 * Opens a Musdus document preview in a new tab.
 * Uses the public URL from resolveMusdusDocumentUrl.
 *
 * @param {string|null|undefined} uri - The URI/path to preview
 * @returns {boolean} - True if opened successfully
 */
export function openMusdusPreview(uri) {
  const publicUrl = resolveMusdusDocumentUrl(uri);
  if (!publicUrl) return false;

  window.open(publicUrl, '_blank', 'noopener,noreferrer');
  return true;
}

/**
 * Downloads a Musdus document as a PDF file.
 * Fetches the file as a Blob and triggers download to avoid cross-origin issues.
 *
 * @param {string|null|undefined} uri - The URI/path to download
 * @param {string} filename - Desired filename (defaults to 'musdus-document.pdf')
 * @returns {Promise<boolean>} - True if download started successfully
 */
export async function downloadMusdusDocument(uri, filename = 'musdus-document.pdf') {
  const publicUrl = resolveMusdusDocumentUrl(uri);
  if (!publicUrl) return false;

  try {
    const response = await fetch(publicUrl);
    if (!response.ok) throw new Error('Failed to fetch document');

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up blob URL after a short delay
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);

    return true;
  } catch (error) {
    console.error('Error downloading Musdus document:', error);
    return false;
  }
}