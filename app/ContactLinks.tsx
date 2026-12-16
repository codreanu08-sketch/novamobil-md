import { Phone, MessageCircle, MessagesSquare } from "lucide-react";
export default function ContactLinks({
  phone,
  message,
}: {
  phone: string;
  message?: string;
}) {
  const digits = phone.replace(/\D/g, "");
  const number = /^0\d{8}$/.test(digits) ? "373" + digits.slice(1) : digits;
  if (!/^\d{8,15}$/.test(number)) return null;
  return (
    <div className="shop-channels">
      <a href={"tel:+" + number}>
        <Phone size={17} />
        {phone}
      </a>
      <a
        href={
          "https://wa.me/" +
          number +
          (message ? "?text=" + encodeURIComponent(message) : "")
        }
        target="_blank"
        rel="noopener noreferrer"
      >
        <MessageCircle size={17} />
        WhatsApp
      </a>
      <a href={"viber://chat?number=%2B" + number}>
        <MessagesSquare size={17} />
        Viber
      </a>
    </div>
  );
}
