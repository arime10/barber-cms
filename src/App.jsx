import React, { useState, useEffect, useRef } from 'react';
import AOS from 'aos';
import 'aos/dist/aos.css';
import { siteData } from './data';

// FİREBASE ENTEGRASYONU
import { db, auth } from './firebase'; 
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';

function App() {
  const [aktifResim, setAktifResim] = useState(0);
  const [adminModu, setAdminModu] = useState(false);
  
  const [girisEkraniAcik, setGirisEkraniAcik] = useState(false);
  const [kullaniciAdi, setKullaniciAdi] = useState(""); 
  const [sifre, setSifre] = useState("");
  
  // ⏳ YENİ: Sayfa Yükleniyor Kontrolü (Flash/Parlama önleyici)
  const [sayfaYukleniyor, setSayfaYukleniyor] = useState(true); 

  // Tümü data.js ve Veritabanı ile senkronize dinamik verilerimiz
  const [dinamikVeri, setDinamikVeri] = useState({
    logoMetin: siteData.logoMetin || "BARBER",
    logoUrl: siteData.logoUrl || "/logo.png",
    randevuLink: siteData.randevuLink || "#",
    hizmetlerBaslik: siteData.hizmetlerBaslik || "Hizmetlerimiz",
    galeriBaslik: siteData.galeriBaslik || "Salonumuzdan Kareler",
    footerAciklama: siteData.footerAciklama || "Profesyonel ekibimizle tarzınızı baştan yaratmak için buradayız.",
    calismaGunleriNotu: siteData.calismaGunleriNotu || "Pazar Günleri Kapalıyız",
    hero: {
      baslik: siteData.hero?.baslik || "",
      altMetin: siteData.hero?.altMetin || "",
      resimler: siteData.hero?.resimler || []
    },
    hizmetler: siteData.hizmetler || [],
    galeri: siteData.galeri || [],
    iletisim: {
      telefon: siteData.iletisim?.telefon || "",
      adres: siteData.iletisim?.adres || "",
      instagramLink: siteData.iletisim?.instagramLink || "",
      saatler: siteData.iletisim?.saatler || "",
      haritaLink: siteData.iletisim?.haritaLink || ""
    }
  });

  const cursorDot = useRef(null);
  const cursorOutline = useRef(null);

  // IMGBB ÜCRETSİZ BULUT RESİM YÜKLEME MOTORU
  const resimYukle = async (file) => {
    if (!file) return null;
    const formData = new FormData();
    formData.append("image", file);
    
    try {
      const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
      const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.success) {
        return data.data.url; 
      } else {
        throw new Error("ImgBB API Hatası");
      }
    } catch (error) {
      console.error("Resim yükleme hatası:", error);
      alert("Resim yüklenirken bir hata oluştu. Lütfen tekrar deneyin.");
      return null;
    }
  };

  // Oturumu hafızada tutma kontrolü
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (kullanici) => {
      if (kullanici) setAdminModu(true);
      else setAdminModu(false);
    });
    return () => unsubscribe();
  }, []);

  // Telefon & Mail Destekli Giriş Fonksiyonu
  const girisYap = async (e) => {
    e.preventDefault();
    try {
      let islemGorecekMail = kullaniciAdi.trim();
      if (!islemGorecekMail.includes('@')) {
        const temizTelefon = islemGorecekMail.replace(/\s+/g, '');
        islemGorecekMail = `${temizTelefon}@barber.com`;
      }
      await signInWithEmailAndPassword(auth, islemGorecekMail, sifre);
      setGirisEkraniAcik(false);
      setKullaniciAdi("");
      setSifre("");
      alert("Sisteme başarıyla giriş yapıldı! Düzenleme araçları aktif.");
    } catch (error) {
      alert("Hatalı Giriş! Lütfen bilgilerinizi kontrol edin.");
      console.error(error);
    }
  };

  const guvenliCikisYap = async () => {
    try {
      await signOut(auth);
      alert("Güvenli bir şekilde çıkış yapıldı.");
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    AOS.init({ duration: 1000, once: true, offset: 100 });

    const zamanlayici = setInterval(() => {
      if (dinamikVeri.hero.resimler.length > 0) {
        setAktifResim((onceki) => onceki === dinamikVeri.hero.resimler.length - 1 ? 0 : onceki + 1);
      }
    }, 5000);

    // VERİTABANI ÇEKME VE OTOMATİK TOHUMLAMA (AUTO-SEED) MOTORU
    const verileriGetir = async () => {
      try {
        const docRef = doc(db, "siteData", "hizmetler");
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          setDinamikVeri({
            logoMetin: data.logoMetin || siteData.logoMetin,
            logoUrl: data.logoUrl || siteData.logoUrl,
            randevuLink: data.randevuLink || siteData.randevuLink,
            hizmetlerBaslik: data.hizmetlerBaslik || siteData.hizmetlerBaslik,
            galeriBaslik: data.galeriBaslik || siteData.galeriBaslik,
            footerAciklama: data.footerAciklama || siteData.footerAciklama,
            calismaGunleriNotu: data.calismaGunleriNotu || siteData.calismaGunleriNotu,
            hero: {
              baslik: data.hero?.baslik || siteData.hero.baslik,
              altMetin: data.hero?.altMetin || siteData.hero.altMetin,
              resimler: data.hero?.resimler || siteData.hero.resimler
            },
            hizmetler: data.hizmetler || siteData.hizmetler,
            galeri: data.galeri || siteData.galeri,
            iletisim: {
              telefon: data.iletisim?.telefon || siteData.iletisim.telefon,
              adres: data.iletisim?.adres || siteData.iletisim.adres,
              instagramLink: data.iletisim?.instagramLink || siteData.iletisim.instagramLink,
              saatler: data.iletisim?.saatler || siteData.iletisim.saatler,
              haritaLink: data.iletisim?.haritaLink || siteData.iletisim.haritaLink
            }
          });
        } else {
          // Eğer veritabanı tamamen boşsa (Yeni hesap devrinde) verileri otomatik oluşturur
          console.log("Veritabanı boş, ilk veriler yükleniyor (Auto-Seed)...");
          await setDoc(docRef, dinamikVeri); 
          alert("Veritabanı başarıyla ilk kez oluşturuldu ve başlangıç verileri yüklendi! 🎉");
        }
      } catch (error) {
        console.error("Firebase verisi çekilemedi:", error);
      } finally {
        // İşlem bitince yükleme ekranını kapat, siteyi göster
        setSayfaYukleniyor(false);
      }
    };
    
    verileriGetir();

    // Özel İmleç (Custom Cursor) Hareketleri
    const moveCursor = (e) => {
      if (!adminModu && cursorDot.current && cursorOutline.current) {
        cursorDot.current.style.left = `${e.clientX}px`;
        cursorDot.current.style.top = `${e.clientY}px`;
        cursorOutline.current.animate({ left: `${e.clientX}px`, top: `${e.clientY}px` }, { duration: 500, fill: "forwards", easing: "ease-out" });
      }
    };

    const handleHover = () => {
      if (!adminModu && cursorOutline.current && cursorDot.current) {
        cursorOutline.current.style.transform = 'translate(-50%, -50%) scale(1.8)';
        cursorOutline.current.style.borderColor = 'rgba(255, 255, 255, 0.5)'; 
        cursorDot.current.style.backgroundColor = 'white'; 
        cursorOutline.current.style.boxShadow = '0 0 20px rgba(255, 255, 255, 0.15)';
        cursorDot.current.style.transform = 'translate(-50%, -50%) scale(0)'; 
      }
    };

    const handleLeave = () => {
      if (!adminModu && cursorOutline.current && cursorDot.current) {
        cursorOutline.current.style.transform = 'translate(-50%, -50%) scale(1)';
        cursorOutline.current.style.borderColor = 'rgba(0, 0, 0, 0.3)';
        cursorDot.current.style.backgroundColor = 'black';
        cursorOutline.current.style.boxShadow = '0 0 10px rgba(0, 0, 0, 0.05)';
        cursorDot.current.style.transform = 'translate(-50%, -50%) scale(1)'; 
      }
    };

    if (!adminModu && !girisEkraniAcik) {
      window.addEventListener('mousemove', moveCursor);
      const interactables = document.querySelectorAll('a, button, img, iframe');
      interactables.forEach(el => {
        el.addEventListener('mouseenter', handleHover);
        el.addEventListener('mouseleave', handleLeave);
      });
    }

    return () => {
      clearInterval(zamanlayici);
      window.removeEventListener('mousemove', moveCursor);
    };
  }, [adminModu, girisEkraniAcik, dinamikVeri.hero.resimler.length]);

  const tumSiteyiKaydet = async () => {
    try {
      const docRef = doc(db, "siteData", "hizmetler");
      await updateDoc(docRef, dinamikVeri);
      alert("Harika! Tüm değişiklikler başarıyla yayınlandı. 🚀");
    } catch (error) {
      console.error("Güncelleme hatası: ", error);
      alert("Kayıt yapılamadı.");
    }
  };

  // 🧱 ŞIK YÜKLEME EKRANI (Açılışta data.js verilerinin parlamasını engeller)
  if (sayfaYukleniyor) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-black">
        <div className="w-12 h-12 border-4 border-gray-800 border-t-white rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className={`font-sans text-gray-900 bg-white selection:bg-black selection:text-white overflow-x-hidden ${adminModu || girisEkraniAcik ? '' : 'lg:cursor-none'}`}>
      
      {/* ŞİFRELİ GİRİŞ EKRANI (MODAL) */}
      {girisEkraniAcik && !adminModu && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[10000] flex items-center justify-center">
          <div className="bg-white p-8 rounded-2xl shadow-2xl w-96 relative" data-aos="zoom-in">
            <button type="button" onClick={() => setGirisEkraniAcik(false)} className="absolute top-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold text-gray-500 transition-colors hover:bg-gray-100 hover:text-black cursor-pointer">✕</button>
            <h2 className="text-2xl font-black mb-6 text-center">Yönetici Girişi</h2>
            <form onSubmit={girisYap} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">E-Posta veya Telefon</label>
                <input type="text" placeholder="ornek@mail.com veya 0555..." value={kullaniciAdi} onChange={(e) => setKullaniciAdi(e.target.value)} required className="w-full border border-gray-300 p-2 rounded focus:outline-none focus:border-black" />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Şifre</label>
                <input type="password" value={sifre} onChange={(e) => setSifre(e.target.value)} required className="w-full border border-gray-300 p-2 rounded focus:outline-none focus:border-black" />
              </div>
              <button type="submit" className="w-full bg-black text-white font-bold py-3 rounded-lg hover:bg-gray-800 transition-colors mt-4">Sisteme Gir</button>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOM CURSOR */}
      {!adminModu && !girisEkraniAcik && (
        <>
          <div ref={cursorDot} className="hidden lg:block w-2 h-2 bg-black rounded-full fixed pointer-events-none z-[9999] transform -translate-x-1/2 -translate-y-1/2 transition-transform duration-300"></div>
          <div ref={cursorOutline} className="hidden lg:block w-12 h-12 border border-black/30 bg-black/5 backdrop-blur-[2px] shadow-[0_0_10px_rgba(0,0,0,0.05)] rounded-full fixed pointer-events-none z-[9998] transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out"></div>
        </>
      )}

      {/* NOISE (GÜRÜLTÜ) EFEKTİ */}
      <div className="fixed inset-0 pointer-events-none z-[9997] opacity-[0.03] mix-blend-overlay" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}></div>

      {/* ADMIN PANEL BUTONLARI */}
      {adminModu && (
        <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2">
          <button onClick={guvenliCikisYap} className="bg-red-600 text-white px-5 py-3 rounded-full shadow-2xl font-bold text-sm tracking-wide hover:bg-red-700 transition-all">🚪 Güvenli Çıkış Yap</button>
          <button onClick={tumSiteyiKaydet} className="bg-green-500 text-white px-5 py-3 rounded-full shadow-2xl font-bold text-sm tracking-wide hover:bg-green-600 transition-all animate-pulse">💾 Değişiklikleri Yayına Al</button>
        </div>
      )}

      {/* 1. NAVBAR */}
      <nav className="flex justify-between items-center px-6 py-4 bg-white/80 backdrop-blur-md fixed w-full top-0 z-50 border-b border-gray-100 transition-all duration-300">
        <div className="flex items-center gap-3 sm:gap-4">
          {dinamikVeri.logoUrl ? (
            <img src={dinamikVeri.logoUrl} alt={dinamikVeri.logoMetin} className="h-10 w-auto max-w-[120px] object-contain rounded-lg shadow-md" />
          ) : (
            <div className="w-10 h-10 bg-black text-white flex items-center justify-center rounded-lg font-bold text-xl shadow-md shrink-0">{dinamikVeri.logoMetin.charAt(0)}</div>
          )}
          {adminModu ? (
            <div className="flex flex-col gap-1">
              <input type="text" value={dinamikVeri.logoMetin} onChange={(e) => setDinamikVeri({ ...dinamikVeri, logoMetin: e.target.value })} className="border-b border-dashed border-black font-black text-xl sm:text-2xl outline-none bg-transparent text-black px-1 w-36 sm:w-48" />
              <label className="text-[10px] text-gray-500 font-bold cursor-pointer">
                📷 Logo değiştir
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; alert("Logo yükleniyor, lütfen bekleyin... ⏳"); const url = await resimYukle(file); if (url) { setDinamikVeri({ ...dinamikVeri, logoUrl: url }); alert("Logo güncellendi! ✅"); } e.target.value = ""; }} />
              </label>
            </div>
          ) : (
            <h1 className="text-xl sm:text-2xl font-black tracking-tighter text-black hidden sm:block">{dinamikVeri.logoMetin}</h1>
          )}
        </div>
        <div className="flex items-center gap-5">
          {adminModu ? ( <input type="text" value={dinamikVeri.randevuLink} placeholder="Randevu Buton Linki" onChange={(e) => setDinamikVeri({...dinamikVeri, randevuLink: e.target.value})} className="border border-dashed border-black p-1 text-xs outline-none rounded text-black bg-white" /> ) : ( <a href={dinamikVeri.randevuLink} target="_blank" rel="noopener noreferrer" className="bg-black text-white px-6 py-2.5 rounded-full text-sm font-bold shadow-md hover:shadow-xl hover:bg-gray-900 transition-all hover:-translate-y-0.5">Randevu Al</a> )}
        </div>
      </nav>

      {/* 2. HERO SECTION */}
      <section className="relative w-full h-[90vh] overflow-hidden flex items-center justify-center bg-black">
        {dinamikVeri.hero.resimler.map((resim, index) => (
          <div key={index} className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === aktifResim ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
            <img src={resim} alt={`Slider ${index}`} className={`w-full h-full object-cover transition-transform duration-[6000ms] ease-out ${index === aktifResim ? 'scale-110' : 'scale-100'}`} />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-20"></div>
        
        {/* HERO ARKA PLAN DEĞİŞTİRİCİ */}
        {adminModu && (
          <div className="absolute top-24 left-6 z-40 bg-black/80 border border-gray-800 p-4 rounded-xl text-white text-xs space-y-3 max-w-xs backdrop-blur-md">
            <p className="font-bold border-b border-gray-700 pb-1">🌅 Arka Plan Slayt Resimleri</p>
            {dinamikVeri.hero.resimler.map((resim, i) => (
              <div key={i} className="flex flex-col gap-1 border-b border-gray-800 pb-2">
                <span className="text-gray-400">Resim {i + 1}:</span>
                <input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files[0]; if (file) { alert("Arka plan yükleniyor, lütfen bekleyin... ⏳"); const url = await resimYukle(file); if (url) { const yeniResimler = [...dinamikVeri.hero.resimler]; yeniResimler[i] = url; setDinamikVeri({...dinamikVeri, hero: {...dinamikVeri.hero, resimler: yeniResimler}}); alert("Arka plan başarıyla değiştirildi! ✅"); } } }} className="bg-gray-900 text-gray-300 p-1.5 w-full rounded border border-gray-700 outline-none text-[10px] file:mr-2 file:py-1 file:px-2 file:rounded-sm file:border-0 file:text-[10px] file:bg-gray-700 file:text-white cursor-pointer" />
              </div>
            ))}
          </div>
        )}

        <div className="relative z-30 text-center px-4 mt-16 w-full max-w-5xl mx-auto flex flex-col items-center">
          {adminModu ? ( <input type="text" value={dinamikVeri.hero.baslik} onChange={(e) => setDinamikVeri({...dinamikVeri, hero: {...dinamikVeri.hero, baslik: e.target.value}})} className="text-6xl md:text-8xl font-black mb-6 text-white bg-black/40 border-b-2 border-dashed border-white/50 outline-none text-center w-full rounded p-2" /> ) : ( <h2 className="text-6xl md:text-8xl font-black mb-6 drop-shadow-2xl text-white tracking-tight" data-aos="zoom-in" data-aos-duration="1500">{dinamikVeri.hero.baslik}</h2> )}
          {adminModu ? ( <textarea value={dinamikVeri.hero.altMetin} onChange={(e) => setDinamikVeri({...dinamikVeri, hero: {...dinamikVeri.hero, altMetin: e.target.value}})} className="text-lg md:text-2xl text-gray-200 mb-10 w-full max-w-2xl bg-black/40 border-b-2 border-dashed border-white/50 outline-none text-center resize-none rounded p-2 overflow-hidden" rows={2} /> ) : ( <p className="text-lg md:text-2xl text-gray-200 mb-10 max-w-2xl mx-auto font-light tracking-wide" data-aos="fade-up" data-aos-delay="400">{dinamikVeri.hero.altMetin}</p> )}
        </div>
      </section>

      {/* 3. HİZMETLER BÖLÜMÜ */}
      <section className="py-24 px-6 max-w-7xl mx-auto overflow-hidden bg-white">
        <div className="text-center mb-16 flex flex-col items-center justify-center">
          {adminModu ? (
            <input type="text" value={dinamikVeri.hizmetlerBaslik} onChange={(e) => setDinamikVeri({...dinamikVeri, hizmetlerBaslik: e.target.value})} className="text-4xl md:text-5xl font-black mb-4 text-black tracking-tight border-b border-dashed border-gray-400 outline-none text-center bg-transparent w-full max-w-md" />
          ) : (
            <h3 className="text-4xl md:text-5xl font-black mb-4 text-black tracking-tight">{dinamikVeri.hizmetlerBaslik}</h3>
          )}
          <div className="w-24 h-1.5 mx-auto bg-black rounded-full mt-2"></div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {dinamikVeri.hizmetler.map((hizmet, index) => (
            <div key={hizmet.id || index} className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-2xl transition-all duration-300 relative cursor-pointer">
              {adminModu && ( <button onClick={(e) => { e.stopPropagation(); const yeniHizmetler = dinamikVeri.hizmetler.filter((_, i) => i !== index); setDinamikVeri({...dinamikVeri, hizmetler: yeniHizmetler}); }} className="absolute top-3 right-3 bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-2.5 py-1.5 rounded-full z-30 shadow-md transition-all">🗑 destruction Kaldır</button> )}
              <div className="overflow-hidden h-64 bg-gray-100 relative">
                <img src={hizmet.resim} alt={hizmet.isim} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out" />
                {adminModu && (
                  <div className="absolute inset-0 bg-black/80 p-4 flex flex-col justify-center items-center z-20">
                    <span className="text-white font-bold text-xs mb-2">📸 Resim Seç:</span>
                    <input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files[0]; if (file) { alert("Hizmet resmi yükleniyor... ⏳"); const url = await resimYukle(file); if (url) { const yeniHizmetler = [...dinamikVeri.hizmetler]; yeniHizmetler[index].resim = url; setDinamikVeri({...dinamikVeri, hizmetler: yeniHizmetler}); alert("Güncellendi! ✅"); } } }} className="bg-gray-900 text-white text-[10px] p-2 w-full rounded border border-gray-700 outline-none file:mr-2 file:py-1 file:px-2 file:rounded-sm file:border-0 file:text-[10px] file:bg-gray-700 file:text-white cursor-pointer" />
                  </div>
                )}
              </div>
              <div className="p-6 text-center border-t-4 border-transparent group-hover:border-black transition-colors duration-300">
                {adminModu ? ( <input type="text" value={hizmet.isim} onChange={(e) => { const yeniHizmetler = [...dinamikVeri.hizmetler]; yeniHizmetler[index].isim = e.target.value; setDinamikVeri({...dinamikVeri, hizmetler: yeniHizmetler}); }} className="border-b border-dashed border-black text-center font-bold text-black outline-none w-full bg-transparent px-1" /> ) : ( <h4 className="text-lg md:text-xl font-bold text-black">{hizmet.isim}</h4> )}
              </div>
            </div>
          ))}
        </div>
        {adminModu && (
          <div className="flex justify-center mt-12">
            <button onClick={() => { const yeniHizmet = { id: Date.now(), isim: "Yeni Hizmet Adı", resim: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?q=80&w=500" }; setDinamikVeri({ ...dinamikVeri, hizmetler: [...dinamikVeri.hizmetler, yeniHizmet] }); }} className="bg-black text-white hover:bg-gray-800 font-bold text-sm px-6 py-3 rounded-full shadow-lg transition-all">➕ Yeni Hizmet Kartı Ekle</button>
          </div>
        )}
      </section>

      {/* 4. GALERİ BÖLÜMÜ */}
      <section className="py-20 px-6 bg-gray-50 overflow-hidden relative">
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-16 flex flex-col items-center justify-center">
            {adminModu ? (
              <input type="text" value={dinamikVeri.galeriBaslik} onChange={(e) => setDinamikVeri({...dinamikVeri, galeriBaslik: e.target.value})} className="text-4xl md:text-5xl font-black mb-4 text-black tracking-tight border-b border-dashed border-gray-400 outline-none text-center bg-transparent w-full max-w-lg" />
            ) : (
              <h3 className="text-4xl md:text-5xl font-black mb-4 text-black tracking-tight">{dinamikVeri.galeriBaslik}</h3>
            )}
            <div className="w-24 h-1.5 mx-auto bg-black rounded-full mt-2"></div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {dinamikVeri.galeri.map((resim, index) => (
              <div key={index} className="overflow-hidden rounded-2xl h-56 md:h-72 shadow-md bg-gray-200 border border-gray-200 relative">
                <img src={resim} alt={`Galeri ${index + 1}`} className="w-full h-full object-cover hover:scale-110 transition-transform duration-500 cursor-pointer" />
                {adminModu && (
                  <div className="absolute inset-0 bg-black/80 p-2 flex flex-col justify-end items-center z-20">
                    <span className="text-white font-bold text-[10px] mb-1">📸 Değiştir:</span>
                    <input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files[0]; if (file) { alert("Galeri resmi yükleniyor... ⏳"); const url = await resimYukle(file); if (url) { const yeniGaleri = [...dinamikVeri.galeri]; yeniGaleri[index] = url; setDinamikVeri({...dinamikVeri, galeri: yeniGaleri}); alert("Güncellendi! ✅"); } } }} className="bg-gray-900 text-white text-[9px] p-1 w-full rounded border border-gray-700 outline-none text-center file:mr-1 file:py-0.5 file:px-1 file:rounded-sm file:border-0 file:text-[9px] file:bg-gray-700 file:text-white cursor-pointer" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FOOTER */}
      <footer className="bg-black text-white py-20 px-6 overflow-hidden relative">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 relative z-10">
          <div>
            {dinamikVeri.logoUrl ? (
              <img src={dinamikVeri.logoUrl} alt={dinamikVeri.logoMetin} className="h-14 w-auto max-w-[160px] object-contain mb-6 rounded-lg" />
            ) : (
              <div className="w-12 h-12 bg-white text-black flex items-center justify-center rounded-lg font-bold text-3xl mb-6 shadow-lg">{dinamikVeri.logoMetin.charAt(0)}</div>
            )}
            <h4 className="text-2xl font-black mb-4 tracking-tighter">{dinamikVeri.logoMetin}</h4>
            
            {/* Düzenlenebilir Alt Açıklama Metni */}
            {adminModu ? (
              <textarea value={dinamikVeri.footerAciklama} onChange={(e) => setDinamikVeri({...dinamikVeri, footerAciklama: e.target.value})} className="text-gray-400 font-light leading-relaxed bg-gray-950 p-1.5 rounded border border-gray-800 outline-none w-full resize-none h-20 text-sm" />
            ) : (
              <p className="text-gray-400 font-light leading-relaxed">{dinamikVeri.footerAciklama}</p>
            )}
          </div>

          <div>
            <h4 className="text-lg font-bold mb-6 uppercase tracking-widest text-white border-b border-gray-800 pb-2">İletişim</h4>
            <div className="space-y-4 text-gray-400 font-light">
              <div className="flex flex-col gap-1">
                <span>📞 Telefon:</span>
                {adminModu ? ( <input type="text" value={dinamikVeri.iletisim.telefon} onChange={(e) => setDinamikVeri({...dinamikVeri, iletisim: {...dinamikVeri.iletisim, telefon: e.target.value}})} className="bg-gray-950 text-white text-sm p-1.5 rounded border border-gray-800 outline-none focus:border-gray-500 w-full" /> ) : ( <p className="text-white font-medium">{dinamikVeri.iletisim.telefon}</p> )}
              </div>
              <div className="flex flex-col gap-1">
                <span>📍 Adres:</span>
                {adminModu ? ( <textarea value={dinamikVeri.iletisim.adres} onChange={(e) => setDinamikVeri({...dinamikVeri, iletisim: {...dinamikVeri.iletisim, adres: e.target.value}})} className="bg-gray-950 text-white text-sm p-1.5 rounded border border-gray-800 outline-none focus:border-gray-500 h-16 resize-none w-full" /> ) : ( <p className="text-white font-medium text-sm leading-relaxed">{dinamikVeri.iletisim.adres}</p> )}
              </div>
              <div className="flex flex-col gap-1 border-t border-gray-900 pt-3">
                <span>🔗 Instagram Profil Linki:</span>
                {adminModu ? ( <input type="text" value={dinamikVeri.iletisim.instagramLink} onChange={(e) => setDinamikVeri({...dinamikVeri, iletisim: {...dinamikVeri.iletisim, instagramLink: e.target.value}})} className="bg-gray-950 text-white text-[11px] p-1.5 rounded border border-gray-800 outline-none w-full" /> ) : ( <a href={dinamikVeri.iletisim.instagramLink} target="_blank" rel="noopener noreferrer" className="text-green-400 hover:underline inline-block mt-1 font-medium">Instagram Profili ➔</a> )}
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-lg font-bold mb-6 uppercase tracking-widest text-white border-b border-gray-800 pb-2">Çalışma Saatleri</h4>
            <div className="space-y-4 text-gray-400 font-light">
              <div className="flex flex-col gap-1">
                <span>🕒 Saatler:</span>
                {adminModu ? ( <input type="text" value={dinamikVeri.iletisim.saatler} onChange={(e) => setDinamikVeri({...dinamikVeri, iletisim: {...dinamikVeri.iletisim, saatler: e.target.value}})} className="bg-gray-950 text-white text-sm p-1.5 rounded border border-gray-800 outline-none w-full" /> ) : ( <p className="text-white font-medium">{dinamikVeri.iletisim.saatler}</p> )}
              </div>
              
              {/* Düzenlenebilir Tatil Günü Notu */}
              {adminModu ? (
                <input type="text" value={dinamikVeri.calismaGunleriNotu} onChange={(e) => setDinamikVeri({...dinamikVeri, calismaGunleriNotu: e.target.value})} className="text-gray-500 text-sm bg-gray-950 p-1.5 rounded border border-gray-800 outline-none w-full mt-2" />
              ) : (
                <p className="text-gray-500 text-sm">{dinamikVeri.calismaGunleriNotu}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="text-lg font-bold uppercase tracking-widest text-white border-b border-gray-800 pb-2">Konum</h4>
            {adminModu && ( <div className="space-y-1 bg-gray-950 p-2 rounded border border-gray-800 mb-2"> <span className="text-[10px] text-gray-400">Google Harita Iframe Src Linki:</span> <input type="text" value={dinamikVeri.iletisim.haritaLink} onChange={(e) => setDinamikVeri({...dinamikVeri, iletisim: {...dinamikVeri.iletisim, haritaLink: e.target.value}})} className="bg-gray-900 text-white text-[10px] p-1 w-full rounded border border-gray-700 outline-none" /> </div> )}
            <div className="h-44 w-full rounded-2xl overflow-hidden shadow-2xl border border-gray-800 bg-gray-900">
              <iframe src={dinamikVeri.iletisim.haritaLink} width="100%" height="100%" style={{ border: 0 }} allowFullScreen="" loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="Google Maps"></iframe>
            </div>
          </div>
        </div>

       <div 
          onDoubleClick={() => !adminModu && setGirisEkraniAcik(true)} 
          className="border-t border-gray-800 mt-20 pt-8 text-center text-gray-500 text-sm font-light relative z-10 cursor-pointer hover:text-gray-400 transition-colors"
        >
          &copy; {new Date().getFullYear()} <span className="text-white font-medium">{dinamikVeri.logoMetin}</span>. Tüm hakları saklıdır. <span className="opacity-0 hover:opacity-100 transition-opacity text-[10px]">🛠️</span>
        </div>
      </footer>
    </div>
  );
}

export default App;