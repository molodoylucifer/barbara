import { LegalPage } from "@/components/LegalPage";
import { seller } from "@/lib/seller";
export const metadata = { title: "Контакты и реквизиты" };
export default function Page() {
  return (
    <LegalPage title="Контакты">
      <p>Продавец: {seller.name}</p>
      <p>ИНН: {seller.inn}</p>
      <p>ОГРН/ОГРНИП: {seller.ogrn}</p>
      <p>Адрес: {seller.address}</p>
      <p>E-mail: {seller.email}</p>
      <p>Телефон: {seller.phone}</p>
    </LegalPage>
  );
}
