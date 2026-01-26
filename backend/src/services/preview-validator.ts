/**
 * Preview URL Validation Service
 * 
 * Validates audio preview URLs by checking Content-Type headers.
 * Detects M4P (protected) formats that AVFoundation cannot play.
 */

import axios from 'axios';

export interface PreviewValidationResult {
  url: string;
  isValid: boolean;
  contentType: string | null;
  isProtected: boolean; // M4P or other DRM
  contentLength: number | null;
  error?: string;
}

/**
 * Validate a preview URL by checking its Content-Type
 * Returns whether the URL is playable (not M4P/DRM protected)
 */
export async function validatePreviewUrl(
  url: string
): Promise<PreviewValidationResult> {
  const t0 = Date.now();
  console.log('[preview-validator] VALIDATE_START', { 
    url: url.substring(0, 100) + '...',
    ts: t0,
  });

  try {
    const response = await axios.head(url, {
      timeout: 5000,
      validateStatus: () => true, // Don't throw on non-2xx
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15',
        'Accept': 'audio/mp4, audio/aac, audio/mpeg, */*',
      },
    });

    const contentType = response.headers['content-type'] || '';
    const contentLength = parseInt(
      response.headers['content-length'] || '0',
      10
    );

    // Check for protected formats
    const isProtected = isProtectedFormat(contentType);

    // Check for valid audio formats
    const isValidFormat =
      contentType.includes('audio/') ||
      contentType.includes('mpeg') ||
      contentType.includes('mp3') ||
      contentType.includes('m4a') ||
      contentType.includes('aac');

    const result = {
      url,
      isValid: response.status === 200 && isValidFormat && !isProtected,
      contentType,
      isProtected,
      contentLength: contentLength || null,
    };

    console.log('[preview-validator] VALIDATE_SUCCESS', {
      url: url.substring(0, 100) + '...',
      statusCode: response.status,
      contentType,
      contentLength,
      isProtected,
      isValid: result.isValid,
      ms: Date.now() - t0,
    });

    return result;
  } catch (error: any) {
    console.error('[preview-validator] VALIDATE_ERROR', {
      url: url.substring(0, 100) + '...',
      error: error?.message,
      ms: Date.now() - t0,
    });

    return {
      url,
      isValid: false,
      contentType: null,
      isProtected: false,
      contentLength: null,
      error: error?.message || 'Validation failed',
    };
  }
}

/**
 * Check if content type indicates a protected format
 * M4P is DRM-protected and AVFoundation cannot play it
 * M4A is unprotected and should be playable
 */
export function isProtectedFormat(contentType: string): boolean {
  const lowerContentType = contentType.toLowerCase();
  
  // Explicitly check for M4P (protected)
  const protectedIndicators = [
    'x-m4p',           // M4P format
    'm4p',              // M4P format
    'audio/x-m4p',      // M4P audio
    'protected',        // Generic protected indicator
    'drm',              // DRM indicator
    'encrypted',        // Encrypted indicator
  ];

  // Check if it's explicitly M4P
  const isM4P = protectedIndicators.some((indicator) =>
    lowerContentType.includes(indicator)
  );

  // M4A should NOT be considered protected
  // M4A is: audio/m4a, audio/x-m4a, audio/mp4 (when it's actually M4A)
  const isM4A = 
    lowerContentType.includes('m4a') && 
    !lowerContentType.includes('m4p');

  if (isM4A) {
    console.log('[preview-validator] DETECTED_M4A', {
      contentType,
      note: 'M4A is unprotected and should be playable',
    });
    return false; // M4A is NOT protected
  }

  return isM4P;
}

/**
 * Get audio format from Content-Type header
 * Distinguishes between M4P (protected) and M4A (unprotected)
 */
export function getFormatFromContentType(contentType: string): string {
  const lowerContentType = contentType.toLowerCase();
  
  if (lowerContentType.includes('mp3') || lowerContentType.includes('mpeg')) return 'mp3';
  
  // Check for M4P first (protected)
  if (lowerContentType.includes('m4p') || lowerContentType.includes('x-m4p')) {
    return 'm4p';
  }
  
  // Then check for M4A (unprotected)
  if (lowerContentType.includes('m4a') || lowerContentType.includes('x-m4a')) {
    return 'm4a';
  }
  
  // audio/mp4 could be either M4A or M4P - check for protected indicators
  if (lowerContentType.includes('audio/mp4')) {
    if (lowerContentType.includes('protected') || 
        lowerContentType.includes('drm') ||
        lowerContentType.includes('encrypted')) {
      return 'm4p';
    }
    // Default to M4A if no protected indicators
    return 'm4a';
  }
  
  if (lowerContentType.includes('aac')) return 'aac';
  if (lowerContentType.includes('wav')) return 'wav';
  if (lowerContentType.includes('ogg')) return 'ogg';
  
  return 'unknown';
}

