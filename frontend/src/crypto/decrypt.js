export async function decryptData(key, iv, cipher) {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    cipher
  )

  return JSON.parse(new TextDecoder().decode(plain))
}
