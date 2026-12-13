export function Footer() {
  return (
    <footer className="border-t border-black px-3 md:px-4 py-6 label flex justify-between">
      <span>© {new Date().getFullYear()}</span>
      <span>Доставка по РФ: СДЭК / курьер</span>
    </footer>
  );
}
