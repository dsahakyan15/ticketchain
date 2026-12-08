export function normalizeTransferEmail(email: string) {
  return email.trim().toLowerCase();
}

export function transferEmailError(email: string, senderEmail: string) {
  const address = normalizeTransferEmail(email);
  if (
    /[<>,;:"\\\[\]]/.test(address) ||
    address.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)
  )
    return "Մուտքագրեք ստացողի վավեր էլ․ հասցեն։";
  if (address === normalizeTransferEmail(senderEmail))
    return "Սա ձեր էլ․ հասցեն է։ Մուտքագրեք ստացողի հասցեն։";
  return "";
}
