import { ShieldCheck } from "lucide-react";
export default function Safety() {
  return (
    <aside className="safety">
      <ShieldCheck size={19} />
      <div>
        <strong>Latihan aman dimulai dari panduan yang tepat.</strong>
        <p>
          Saran AI adalah panduan latihan umum, bukan pengganti arahan personal
          trainer (PT) atau nasihat medis. Mulai dengan beban ringan. Hentikan
          latihan jika terasa nyeri; konsultasikan cedera atau kondisi kesehatan
          kepada PT / tenaga kesehatan.
        </p>
      </div>
    </aside>
  );
}
