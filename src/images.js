export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

const toDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result)
  reader.onerror = () => reject(new Error('Không đọc được ảnh'))
  reader.readAsDataURL(file)
})

// Có uploadImage thì dùng URL server trả về; không có thì nhúng base64.
export async function toImageUrl(file, { uploadImage, maxImageSize } = {}) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Chỉ nhận ảnh PNG, JPG, GIF hoặc WebP')
  if (maxImageSize && file.size > maxImageSize * 1024 * 1024) throw new Error(`Ảnh vượt quá ${maxImageSize} MB`)
  if (!uploadImage) return toDataUrl(file)
  const url = await uploadImage(file)
  if (typeof url !== 'string' || !url) throw new Error('uploadImage phải trả về URL của ảnh')
  return url
}
