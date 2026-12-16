// Реквизиты продавца. Задаются в Vercel → Settings → Environment Variables (NEXT_PUBLIC_SELLER_*).
// Пока не заполнено — на сайте показывается пометка «[укажите …]».
const v = (x: string | undefined, hint: string) => (x && x.trim() ? x.trim() : `[укажите ${hint}]`);
export const seller = {
  name: v(process.env.NEXT_PUBLIC_SELLER_NAME, "ФИО ИП / название ООО"),
  inn: v(process.env.NEXT_PUBLIC_SELLER_INN, "ИНН"),
  ogrn: v(process.env.NEXT_PUBLIC_SELLER_OGRN, "ОГРН/ОГРНИП"),
  address: v(process.env.NEXT_PUBLIC_SELLER_ADDRESS, "юридический адрес"),
  email: v(process.env.NEXT_PUBLIC_SELLER_EMAIL, "e-mail"),
  phone: v(process.env.NEXT_PUBLIC_SELLER_PHONE, "телефон"),
};
export const year = new Date().getFullYear();
