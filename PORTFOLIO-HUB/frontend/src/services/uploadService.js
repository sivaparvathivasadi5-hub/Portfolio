const MAX_IMAGE_SIZE = 2 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_CERTIFICATE_SIZE = 5 * 1024 * 1024
const CERTIFICATE_TYPES = ['application/pdf', ...IMAGE_TYPES]

export function validateImageFile(file) {
  if (!file) throw new Error('Choose an image file.')
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Choose a JPEG, PNG, WebP, or GIF image.')
  if (file.size > MAX_IMAGE_SIZE) throw new Error('Image must be 2 MB or smaller.')
  return { file, previewUrl: URL.createObjectURL(file), name: file.name, size: file.size }
}

export function releaseImagePreview(previewUrl) {
  if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl)
}

export function validateCertificateFile(file) {
  if (!file) throw new Error('Choose a certificate file.')
  if (!CERTIFICATE_TYPES.includes(file.type)) throw new Error('Choose a PDF, JPEG, PNG, WebP, or GIF file.')
  if (file.size < 1 || file.size > (file.type === 'application/pdf' ? MAX_CERTIFICATE_SIZE : MAX_IMAGE_SIZE)) throw new Error(file.type === 'application/pdf' ? 'PDF must be 5 MB or smaller.' : 'Image must be 2 MB or smaller.')
  return { file, previewUrl: URL.createObjectURL(file), name: file.name, size: file.size, mimeType: file.type }
}
