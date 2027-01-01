import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, setDoc, collection, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAx6B6N7vMk-Cs78vg8pdM90KNx2ZoB1zs",
  authDomain: "m4ssiv-mu-tools.firebaseapp.com",
  projectId: "m4ssiv-mu-tools",
  storageBucket: "m4ssiv-mu-tools.firebasestorage.app",
  messagingSenderId: "347183436765",
  appId: "1:347183436765:web:e762e9e7edd9224ce4dc34"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const db = getFirestore(app);

// Adresy e-mail kont Google z uprawnieniami do edycji Księgi Zapytań
const FAQ_ADMIN_EMAILS = ['gwgpolska@gmail.com'];

function isFaqAdmin(user) {
  const activeUser = user !== undefined ? user : auth.currentUser;
  const email = (activeUser?.email || '').trim().toLowerCase();
  return Boolean(email) && FAQ_ADMIN_EMAILS.includes(email);
}

// ==========================================
// 1. GLOBALNE FUNKCJE I ZAKŁADKI
// ==========================================
function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function renderChannelBadge(ch) {
  const chNum = parseInt(ch, 10);
  const isPvp = chNum === 5 || chNum === 9 || chNum === 10;
  const isGold = chNum >= 1 && chNum <= 5;
  const typeClass = isPvp ? 'ch-pvp' : 'ch-pvm';
  const goldHtml = isGold ? '<span class="ch-gold-tag">GOLD</span>' : '';
  return `<span class="boss-ch-pill ${typeClass}">CH ${escapeHTML(ch)}${goldHtml}</span>`;
}

function switchTab(viewId) {
  const protectedViews = ['bossView', 'eventsView'];
  const isLoggedIn = (auth && auth.currentUser) || localStorage.getItem("mu_logged_in") === "true";
  if (protectedViews.includes(viewId) && !isLoggedIn) {
    alert("Dostęp do tej zakładki wymaga wcześniejszego zalogowania się kontem Google na samej górze strony.");
    const loginSection = document.getElementById("google-login-container");
    if (loginSection) loginSection.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  const views = ['homeView', 'calcView', 'bossView', 'timerView', 'eventsView', 'speedView', 'faqView', 'sbView'];

  views.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      if (id === viewId) {
        el.classList.remove('hidden');
        el.style.display = 'block';
      } else {
        el.classList.add('hidden');
        el.style.display = 'none';
      }
    }
  });

  const buttons = document.querySelectorAll('.tab-btn');
  buttons.forEach(btn => btn.classList.remove('active'));

  if (viewId === 'homeView') {
    document.getElementById('tabHomeBtn')?.classList.add('active');
    if (typeof window.refreshWorldAndEvents === 'function') window.refreshWorldAndEvents(true);
  }
  if (viewId === 'calcView') document.getElementById('tabCalcBtn')?.classList.add('active');
  if (viewId === 'bossView') document.getElementById('tabBossBtn')?.classList.add('active');
  if (viewId === 'timerView') document.getElementById('tabTimerBtn')?.classList.add('active');
  if (viewId === 'eventsView') {
    document.getElementById('tabEventsBtn')?.classList.add('active');
    if (typeof window.refreshWorldAndEvents === 'function') window.refreshWorldAndEvents(true);
  }
  if (viewId === 'faqView') document.getElementById('tabFaqBtn')?.classList.add('active');
  if (viewId === 'sbView') document.getElementById('tabSbBtn')?.classList.add('active');
  if (viewId === 'speedView') {
    document.getElementById('tabSpeedBtn')?.classList.add('active');
    if (typeof updateSpeedGaps === 'function') {
      updateSpeedGaps();
    }
  }
}

window.switchTab = switchTab;

const legalDocuments = {
  regulamin: `
    <h1 id="legalModalTitle">Regulamin Serwisu M4SS1V Tools</h1>
    <p class="legal-updated">Ostatnia aktualizacja: 2026 rok</p>

    <h2>1. Postanowienia ogólne</h2>
    <p>Niniejszy regulamin określa zasady korzystania z serwisu internetowego M4SS1V Tools, dostępnego pod adresem strony głównej. Serwis ma charakter hobbystyczny, pomocniczy i został stworzony przez graczy dla społeczności gry MU Online.</p>

    <h2>2. Charakter hobbystyczny i prawa autorskie</h2>
    <p>Wszystkie znaki towarowe, logotypy, nazwy postaci oraz materiały związane z grą MU Online są wyłączną własnością firmy <strong>Webzen Inc.</strong> Serwis M4SS1V Tools jest niezależnym projektem niekomercyjnym i nie jest w żaden sposób oficjalnie powiązany, sponsorowany ani popierany przez Webzen Inc.</p>

    <h2>3. Zasady korzystania z narzędzi</h2>
    <p>Korzystanie z narzędzi dostępnych w serwisie (takich jak kalkulatory EXP, timery bossów, harmonogramy eventów czy progi prędkości ataku) jest całkowicie darmowe. Użytkownik zobowiązuje się do korzystania z serwisu w sposób zgodny z prawem, dobrymi obyczajami oraz niniejszym regulaminem.</p>

    <h2>4. Ograniczenie odpowiedzialności</h2>
    <p>Autor serwisu nie ponosi odpowiedzialności za jakiekolwiek ewentualne straty w grze, błędne obliczenia wynikające z aktualizacji po stronie twórców gry, przerwy w działaniu serwisu czy problemy techniczne niezależne od administratora.</p>

    <h2>5. Postanowienia końcowe</h2>
    <p>Wszelkie pytania, sugestie lub zgłoszenia dotyczące działania serwisu można kierować drogą elektroniczną na adres e-mail: <strong style="color: #00b37e;">gwgpolska@gmail.com</strong> lub za pośrednictwem dostępnych kanałów społecznościowych powiązanych z projektem M4SS1V.</p>
  `,
  polityka: `
    <h1 id="legalModalTitle">Polityka Prywatności i Plików Cookies</h1>
    <p class="legal-updated">Ostatnia aktualizacja: 2026 rok</p>

    <h2>1. Informacje ogólne i Administrator danych</h2>
    <p>Niniejsza Polityka Prywatności określa zasady przetwarzania danych osobowych oraz wykorzystywania plików cookies i pamięci lokalnej w serwisie <strong>M4SS1V Tools</strong>.</p>
    <p>Administratorem danych serwisu jest twórca projektu M4SS1V Tools. Wszelkie pytania, wątpliwości oraz wnioski dotyczące przetwarzania danych osobowych można kierować bezpośrednio na adres e-mail: <strong style="color: #00b37e;">gwgpolska@gmail.com</strong>.</p>

    <h2>2. Zakres zbieranych danych (Logowanie Google / Firebase)</h2>
    <p>Podczas logowania do serwisu za pośrednictwem konta Google (usługa Firebase Authentication / Google Cloud) zbierane i przetwarzane są następujące dane:</p>
    <ul>
      <li><strong>Adres e-mail</strong> powiązany z kontem Google.</li>
      <li><strong>Publiczna nazwa wyświetlana</strong> (nick / imię podane w profilu Google).</li>
      <li><strong>Unikalny identyfikator konta (UID)</strong> generowany automatycznie przez Firebase.</li>
      <li><strong>Statusy zgód</strong> (potwierdzenie akceptacji Regulaminu oraz ewentualnej dobrowolnej zgody marketingowej).</li>
      <li><strong>Data i godzina ostatniego logowania</strong>.</li>
    </ul>
    <p>Serwis nie przetwarza haseł użytkowników (uwierzytelnianie odbywa się w całości po bezpiecznej stronie firmy Google).</p>

    <h2>3. Cel przetwarzania danych</h2>
    <p>Dane użytkowników przetwarzane są w następujących celach:</p>
    <ul>
      <li><strong>Uwierzytelnienie i autoryzacja</strong> – zapewnienie bezpiecznego dostępu do zastrzeżonych funkcji serwisu (m.in. Boss Timer, terminarz eventów).</li>
      <li><strong>Komunikacja i aktualizacje</strong> – przesyłanie informacji o nowych narzędziach i aktualizacjach w M4SS1V Tools (wyłącznie w przypadku zaznaczenia dobrowolnej zgody marketingowej).</li>
      <li><strong>Zapewnienie bezpieczeństwa i stabilności serwisu</strong>.</li>
    </ul>

    <h2>4. Pliki Cookies i Pamięć Lokalna (LocalStorage)</h2>
    <p>Serwis wykorzystuje mechanizm <strong>LocalStorage</strong> przeglądarki oraz pliki cookies w celu:</p>
    <ul>
      <li>Utrzymania aktywnej sesji zalogowanego użytkownika.</li>
      <li>Zapamiętania faktu zaakceptowania regulaminu oraz banera cookies.</li>
      <li>Lokalnego przechowywania konfiguracji narzędzi (m.in. dodanych respawnów bossów, aktywnych własnych timerów gracza, wybranych filtrów). Dane te zapisywane są bezpośrednio na urządzeniu użytkownika.</li>
    </ul>
    <p>Użytkownik może w każdej chwili wyczyścić pamięć podręczną lub zablokować pliki cookies w ustawieniach swojej przeglądarki internetowej.</p>

    <h2>5. Narzędzia analityczne (Google Analytics)</h2>
    <p>Serwis korzysta z Google Analytics (tag: <code>G-H68M65N7FL</code>) w celu gromadzenia zanonimizowanych danych statystycznych o ruchu na stronie (np. liczba odwiedzin, typ urządzenia, popularność poszczególnych zakładek). Dane te służą wyłącznie do rozwoju serwisu i optymalizacji działania narzędzi pod kątem graczy.</p>

    <h2>6. Prawa Użytkownika (RODO)</h2>
    <p>Każdemu użytkownikowi przysługują prawa wynikające z Ogólnego Rozporządzenia o Ochronie Danych (RODO):</p>
    <ul>
      <li><strong>Prawo wglądu</strong> do swoich danych osobowych przechowywanych w serwisie.</li>
      <li><strong>Prawo do sprostowania</strong> lub zaktualizowania swoich danych.</li>
      <li><strong>Prawo do usunięcia danych („prawo do bycia zapomnianym”)</strong> – w celu całkowitego i bezpowrotnego usunięcia swojego konta oraz danych z bazy Firestore wystarczy przesłać krótką wiadomość z powiązanego adresu e-mail na: <strong style="color: #00b37e;">gwgpolska@gmail.com</strong>.</li>
      <li><strong>Prawo do wycofania zgody marketingowej</strong> w dowolnym momencie.</li>
    </ul>

    <h2>7. Bezpieczeństwo i udostępnianie danych</h2>
    <p>Dane użytkowników są przechowywane w bezpiecznej infrastrukturze chmurowej <strong>Google Firebase Firestore</strong> z wdrożonymi regułami autoryzacji (dostęp wyłącznie dla zweryfikowanego właściciela rekordu). Dane nie są sprzedawane, wypożyczane ani przekazywane podmiotom trzecim w celach handlowych.</p>
  `
};

let legalModalPushedHistory = false;

function hideLegalModalDom() {
  const modal = document.getElementById('legalModal');
  if (!modal) return;
  modal.classList.add('hidden');
  document.body.style.overflow = '';
}

function openLegalModal(docKey, e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const modal = document.getElementById('legalModal');
  const contentEl = document.getElementById('legalModalContent');
  if (!modal || !contentEl || !legalDocuments[docKey]) return;

  contentEl.innerHTML = legalDocuments[docKey];
  contentEl.scrollTop = 0;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  if (!legalModalPushedHistory) {
    try {
      history.pushState({ legalModal: docKey }, '');
      legalModalPushedHistory = true;
    } catch (_) {}
  }
}

function closeLegalModal() {
  const modal = document.getElementById('legalModal');
  if (!modal || modal.classList.contains('hidden')) return;

  if (legalModalPushedHistory) {
    legalModalPushedHistory = false;
    try {
      history.back();
    } catch (_) {}
  }
  hideLegalModalDom();
}

window.addEventListener('popstate', () => {
  legalModalPushedHistory = false;
  hideLegalModalDom();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeLegalModal();
  }
});

window.openLegalModal = openLegalModal;
window.closeLegalModal = closeLegalModal;


// ==========================================
// 2. BAZA DANYCH SPEED GAPS
// ==========================================
const speedGapsData = {
  dw: {
    name: "Dark Wizard / SM / Grand Master",
    img: "img/sm.png",
    agiRatio: "10 Agility = 1 Speed",
    skills: [
      {
        skillName: "Meteor Storm",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 127" },
          { lvlGap: "Lvl 2", speed: "128 - 155" },
          { lvlGap: "Lvl 3", speed: "156 - 188" },
          { lvlGap: "Lvl 4", speed: "189 - 229" },
          { lvlGap: "Lvl 5", speed: "230 - 283" },
          { lvlGap: "Lvl 6", speed: "284 - 288" }
        ]
      }
    ]
  },
  dk: {
    name: "Dark Knight / BK / BM",
    img: "img/party.png",
    agiRatio: "15 Agility = 1 Speed",
    skills: [
      {
        skillName: "Blow",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 131" },
          { lvlGap: "Lvl 2", speed: "132 - 156" },
          { lvlGap: "Lvl 3", speed: "157 - 187" },
          { lvlGap: "Lvl 4", speed: "188 - 229" },
          { lvlGap: "Lvl 5", speed: "230 - 287" },
          { lvlGap: "Lvl 6", speed: "288" }
        ]
      }
    ]
  },
  elf: {
    name: "Fairy Elf / Muse Elf / High Elf",
    img: "img/party.png",
    agiRatio: "22 Agility = 1 Speed",
    skills: [
      {
        skillName: "Raining Arrow",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 151" },
          { lvlGap: "Lvl 2", speed: "152 - 187" },
          { lvlGap: "Lvl 3", speed: "188 - 237" },
          { lvlGap: "Lvl 4", speed: "238 - 275" }
        ]
      },
      {
        skillName: "Triple Shot, Ice Arrow, Focus Shot",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 174" },
          { lvlGap: "Lvl 2", speed: "175 - 216" },
          { lvlGap: "Lvl 3", speed: "217 - 274" },
          { lvlGap: "Lvl 4", speed: "275 - FULL" }
        ]
      },
      {
        skillName: "Holy Bolt, Buffs",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 119" },
          { lvlGap: "Lvl 2", speed: "120 - 141" },
          { lvlGap: "Lvl 3", speed: "142 - 167" },
          { lvlGap: "Lvl 4", speed: "168 - 199" },
          { lvlGap: "Lvl 5", speed: "200 - 238" },
          { lvlGap: "Lvl 6", speed: "239 - FULL" }
        ]
      }
    ]
  },
  mg: {
    name: "Magic Gladiator / Duel Master",
    img: "img/party.png",
    agiRatio: "10 Agility = 1 Speed",
    skills: [
      {
        skillName: "Chaos Blade, Fire Blood",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 188" },
          { lvlGap: "Lvl 2", speed: "189 - 210" },
          { lvlGap: "Lvl 3", speed: "211 - 236" },
          { lvlGap: "Lvl 4", speed: "237 - 269" },
          { lvlGap: "Lvl 5", speed: "270 - 312" },
          { lvlGap: "Lvl 6", speed: "313 - 351" }
        ]
      },
      {
        skillName: "Gigantic Storm, Havok Spear, Dark Blast",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 186" },
          { lvlGap: "Lvl 2", speed: "187 - 208" },
          { lvlGap: "Lvl 3", speed: "209 - 239" },
          { lvlGap: "Lvl 4", speed: "240 - 281" },
          { lvlGap: "Lvl 5", speed: "282 - 339" },
          { lvlGap: "Lvl 6", speed: "340 - 351" }
        ]
      }
    ]
  },
  dl: {
    name: "Dark Lord / Lord Emperor",
    img: "img/party.png",
    agiRatio: "10 Agility = 1 Speed",
    skills: [
      {
        skillName: "All Skills",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 140" },
          { lvlGap: "Lvl 2", speed: "141 - 162" },
          { lvlGap: "Lvl 3", speed: "163 - 189" },
          { lvlGap: "Lvl 4", speed: "190 - 225" },
          { lvlGap: "Lvl 5", speed: "226 - 273" },
          { lvlGap: "Lvl 6", speed: "274 - FULL" }
        ]
      }
    ]
  },
  sum: {
    name: "Summoner / Dimension Master",
    img: "img/party.png",
    agiRatio: "20 Agility = 1 Speed",
    skills: [
      {
        skillName: "Fire Beast",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 102" },
          { lvlGap: "Lvl 2", speed: "103 - 124" },
          { lvlGap: "Lvl 3", speed: "125 - 151" },
          { lvlGap: "Lvl 4", speed: "152 - 187" },
          { lvlGap: "Lvl 5", speed: "188 - FULL" }
        ]
      },
      {
        skillName: "Death Scythe",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 119" },
          { lvlGap: "Lvl 2", speed: "120 - 134" },
          { lvlGap: "Lvl 3", speed: "135 - 151" },
          { lvlGap: "Lvl 4", speed: "152 - 170" },
          { lvlGap: "Lvl 5", speed: "171 - FULL" }
        ]
      }
    ]
  },
  rf: {
    name: "Rage Fighter / Fist Master",
    img: "img/party.png",
    agiRatio: "8 Agility = 1 Speed",
    skills: [
      {
        skillName: "Dark Side",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 283" },
          { lvlGap: "Lvl 2", speed: "284 - 314" },
          { lvlGap: "Lvl 3", speed: "315 - 349" },
          { lvlGap: "Lvl 4", speed: "350 - 391" },
          { lvlGap: "Lvl 5", speed: "392 - 440" },
          { lvlGap: "Lvl 6", speed: "441 - FULL" }
        ]
      },
      {
        skillName: "Spirit Hook",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 161" },
          { lvlGap: "Lvl 2", speed: "162 - 199" },
          { lvlGap: "Lvl 3", speed: "200 - 245" },
          { lvlGap: "Lvl 4", speed: "246 - 298" },
          { lvlGap: "Lvl 5", speed: "299 - 366" },
          { lvlGap: "Lvl 6", speed: "367 - FULL" }
        ]
      }
    ]
  },
  gl: {
    name: "Grow Lancer / Mirage Lancer",
    img: "img/party.png",
    agiRatio: "20 Agility = 1 Speed",
    skills: [
      {
        skillName: "Oversting",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 149" },
          { lvlGap: "Lvl 2", speed: "150 - 169" },
          { lvlGap: "Lvl 3", speed: "170 - 191" },
          { lvlGap: "Lvl 4", speed: "192 - 217" },
          { lvlGap: "Lvl 5", speed: "218 - 247" },
          { lvlGap: "Lvl 6", speed: "248 - FULL" }
        ]
      },
      {
        skillName: "Wild Breath",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 119" },
          { lvlGap: "Lvl 2", speed: "120 - 141" },
          { lvlGap: "Lvl 3", speed: "142 - 168" },
          { lvlGap: "Lvl 4", speed: "169 - 199" },
          { lvlGap: "Lvl 5", speed: "200 - 238" },
          { lvlGap: "Lvl 6", speed: "239 - FULL" }
        ]
      }
    ]
  },
  rw: {
    name: "Rune Wizard / Rune Master",
    img: "img/party.png",
    agiRatio: "12 Agility = 1 Speed",
    skills: [
      {
        skillName: "Lightning Storm",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 165" },
          { lvlGap: "Lvl 2", speed: "166 - 183" },
          { lvlGap: "Lvl 3", speed: "184 - 202" },
          { lvlGap: "Lvl 4", speed: "203 - 224" },
          { lvlGap: "Lvl 5", speed: "225 - 249" },
          { lvlGap: "Lvl 6", speed: "250 - FULL" }
        ]
      },
      {
        skillName: "Magic Arrow",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 173" },
          { lvlGap: "Lvl 2", speed: "174 - 193" },
          { lvlGap: "Lvl 3", speed: "194 - 216" },
          { lvlGap: "Lvl 4", speed: "217 - 242" },
          { lvlGap: "Lvl 5", speed: "243 - 273" },
          { lvlGap: "Lvl 6", speed: "274 - FULL" }
        ]
      }
    ]
  },
  sl: {
    name: "Slayer / Royal Slayer",
    img: "img/party.png",
    agiRatio: "10 Agility = 1 Speed",
    skills: [
      {
        skillName: "Pierce Attack",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 237" },
          { lvlGap: "Lvl 2", speed: "238 - 299" },
          { lvlGap: "Lvl 3", speed: "300 - 371" },
          { lvlGap: "Lvl 4", speed: "372 - FULL" }
        ]
      },
      {
        skillName: "Inertia Sword",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 239" },
          { lvlGap: "Lvl 2", speed: "240 - 284" },
          { lvlGap: "Lvl 3", speed: "285 - 340" },
          { lvlGap: "Lvl 4", speed: "341 - FULL" }
        ]
      }
    ]
  },
  gc: {
    name: "Gun Crusher / Master Gunner",
    img: "img/party.png",
    agiRatio: "15 Agility = 1 Speed",
    skills: [
      {
        skillName: "Busting Flare",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 122" },
          { lvlGap: "Lvl 2", speed: "123 - 141" },
          { lvlGap: "Lvl 3", speed: "142 - 166" },
          { lvlGap: "Lvl 4", speed: "167 - 198" },
          { lvlGap: "Lvl 5", speed: "199 - 245" },
          { lvlGap: "Lvl 6", speed: "246 - FULL" }
        ]
      }
    ]
  },
  ww: {
    name: "White Wizard / Glory Wizard",
    img: "img/party.png",
    agiRatio: "10 Agility = 1 Speed",
    skills: [
      {
        skillName: "Spear Storm",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 127" },
          { lvlGap: "Lvl 2", speed: "128 - 155" },
          { lvlGap: "Lvl 3", speed: "156 - 188" },
          { lvlGap: "Lvl 4", speed: "189 - 229" },
          { lvlGap: "Lvl 5", speed: "230 - 283" },
          { lvlGap: "Lvl 6", speed: "284 - 304" }
        ]
      }
    ]
  },
  lem: {
    name: "Lemuria / Mage",
    img: "img/party.png",
    agiRatio: "10 Agility = 1 Speed",
    skills: [
      {
        skillName: "Ultimate Force",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 147" },
          { lvlGap: "Lvl 2", speed: "148 - 164" },
          { lvlGap: "Lvl 3", speed: "165 - 184" },
          { lvlGap: "Lvl 4", speed: "185 - 211" },
          { lvlGap: "Lvl 5", speed: "212 - 247" },
          { lvlGap: "Lvl 6", speed: "248 - FULL" }
        ]
      }
    ]
  },
  ik: {
    name: "Illusion Knight / Mystic Knight",
    img: "img/party.png",
    agiRatio: "10 Agility = 1 Speed",
    skills: [
      {
        skillName: "Blade Storm",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 216" },
          { lvlGap: "Lvl 2", speed: "217 - 239" },
          { lvlGap: "Lvl 3", speed: "240 - 266" },
          { lvlGap: "Lvl 4", speed: "267 - 299" },
          { lvlGap: "Lvl 5", speed: "300 - 341" },
          { lvlGap: "Lvl 6", speed: "342 - 350" }
        ]
      }
    ]
  },
  al: {
    name: "Alchemist / Alchemic Master",
    img: "img/party.png",
    agiRatio: "11 Agility = 1 Speed",
    skills: [
      {
        skillName: "Countless Weapon",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 147" },
          { lvlGap: "Lvl 2", speed: "148 - 175" },
          { lvlGap: "Lvl 3", speed: "176 - 208" },
          { lvlGap: "Lvl 4", speed: "209 - 249" },
          { lvlGap: "Lvl 5", speed: "250 - 303" },
          { lvlGap: "Lvl 6", speed: "304 - 329" }
        ]
      }
    ]
  },
  cru: {
    name: "Crusader",
    img: "img/party.png",
    agiRatio: "12 Agility = 1 Speed",
    skills: [
      {
        skillName: "Sacred Impact",
        gaps: [
          { lvlGap: "Lvl 1", speed: "1 - 109" },
          { lvlGap: "Lvl 2", speed: "110 - 124" },
          { lvlGap: "Lvl 3", speed: "125 - 140" },
          { lvlGap: "Lvl 4", speed: "141 - 159" },
          { lvlGap: "Lvl 5", speed: "160 - 182" },
          { lvlGap: "Lvl 6", speed: "183 - 210" },
          { lvlGap: "Lvl 7", speed: "211 - 243" },
          { lvlGap: "Lvl 8", speed: "244 - 284" },
          { lvlGap: "Lvl 9", speed: "285" }
        ]
      }
    ]
  }
};

function updateSpeedGaps() {
  const heroSelect = document.getElementById('hero-class');
  if (!heroSelect) return;

  const selectedClass = heroSelect.value;
  const data = speedGapsData[selectedClass];
  if (!data) return;

  const heroNameEl = document.getElementById('hero-name');
  const heroImgEl = document.getElementById('hero-img');

  if (heroNameEl) heroNameEl.innerText = data.name;
  if (heroImgEl) {
    heroImgEl.src = data.img;
    heroImgEl.onerror = function() { this.src = 'img/party.png'; };
  }

  const agiContainer = document.getElementById('agi-ratio-container');
  if (agiContainer) {
    agiContainer.innerHTML = `
      <div class="agi-title">Przelicznik Agility:</div>
      <div class="agi-value">${data.agiRatio}</div>
    `;
  }

  const container = document.getElementById('gap-info-content');
  if (!container) return;

  let html = '';
  data.skills.forEach(sk => {
    html += `
      <div class="skill-section">
        <h4 class="skill-title">Czar / Skill: <span>${sk.skillName}</span></h4>
        <div class="table-container">
          <table class="boss-table gap-table">
            <thead>
              <tr>
                <th style="width: 35%;">GAP (Lvl)</th>
                <th>SPEED</th>
              </tr>
            </thead>
            <tbody>
    `;

    sk.gaps.forEach(item => {
      html += `
        <tr>
          <td style="font-weight: bold; color: #00b37e;">${item.lvlGap}</td>
          <td>${item.speed}</td>
        </tr>
      `;
    });

    html += `
            </tbody>
          </table>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

// ==========================================
// 3. GŁÓWNY START APLIKACJI
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  switchTab('homeView');

  // Podwójne kliknięcie zaznacza input
  document.querySelectorAll('input').forEach(input => {
    input.addEventListener('dblclick', function () {
      this.select();
    });
  });

  // ==========================================
  // OBSŁUGA BANERU COOKIES
  // ==========================================
  const cookieBanner = document.getElementById('cookieBanner');
  const acceptBtn = document.getElementById('acceptCookiesBtn');

  if (!localStorage.getItem('mu_cookies_accepted')) {
    if (cookieBanner) cookieBanner.style.display = 'block';
  }

  acceptBtn?.addEventListener('click', () => {
    localStorage.setItem('mu_cookies_accepted', 'true');
    if (cookieBanner) {
      cookieBanner.style.opacity = '0';
      cookieBanner.style.transition = 'opacity 0.3s ease';
      setTimeout(() => {
        cookieBanner.style.display = 'none';
      }, 300);
    }
  });

  // Przypisanie nawigacji zakładek
  document.getElementById('tabHomeBtn')?.addEventListener('click', () => switchTab('homeView'));
  document.getElementById('tabCalcBtn')?.addEventListener('click', () => switchTab('calcView'));
  document.getElementById('tabBossBtn')?.addEventListener('click', () => switchTab('bossView'));
  document.getElementById('tabTimerBtn')?.addEventListener('click', () => switchTab('timerView'));
  document.getElementById('tabEventsBtn')?.addEventListener('click', () => switchTab('eventsView'));
  document.getElementById('tabSpeedBtn')?.addEventListener('click', () => switchTab('speedView'));
  document.getElementById('tabFaqBtn')?.addEventListener('click', () => switchTab('faqView'));
  document.getElementById('tabSbBtn')?.addEventListener('click', () => switchTab('sbView'));

  // Listener zmiany klasy w speed gaps
  document.getElementById('hero-class')?.addEventListener('change', updateSpeedGaps);

  // SYSTEM DŹWIĘKÓW
  const eventSound = new Audio('sound/iEventStart.wav');
  const sounds = {
    click: new Audio('sound/eMeleeHit5.wav'),
    warning: new Audio('sound/eMedal.wav'),
    ready: new Audio('sound/eGem.wav')
  };

  let audioUnlocked = false;
  function unlockAudio() {
    if (audioUnlocked) return;
    [...Object.values(sounds), eventSound].forEach(snd => {
      snd.play().then(() => {
        snd.pause();
        snd.currentTime = 0;
      }).catch(() => {});
    });
    audioUnlocked = true;
    document.removeEventListener('click', unlockAudio);
  }
  document.addEventListener('click', unlockAudio);

  function playSound(type) {
    if (sounds[type]) {
      sounds[type].currentTime = 0;
      sounds[type].play().catch(err => console.log("Audio zablokowane:", err));
    }
  }

  const playedWarning = new Set();
  const playedReady = new Set();

  // ==========================================
  // 4. KALKULATOR EXP (PIERWOTNY)
  // ==========================================
  const calcBtn = document.getElementById('calcBtn');

  function calculateTime(currentLevel, desiredLevel, expPerSecond, barValue, expDatabase) {
    if (desiredLevel <= currentLevel) throw new Error("Docelowy level musi być większy niż aktualny.");
    if (expPerSecond <= 0) throw new Error("EXP na sekundę musi być większy od zera.");
    if (barValue < 0 || barValue > 10) throw new Error("Bar musi być w zakresie 0–10.");

    const expThisLevel = expDatabase[currentLevel];
    if (expThisLevel === undefined) throw new Error(`Brak danych EXP dla poziomu ${currentLevel}.`);

    const progressRatio = barValue / 10.0;
    const remainingInCurrent = expThisLevel * (1.0 - progressRatio);

    let remainingFullLevels = 0;
    for (let lvl = currentLevel + 1; lvl < desiredLevel; lvl++) {
      if (expDatabase[lvl] !== undefined) {
        remainingFullLevels += expDatabase[lvl];
      } else {
        throw new Error(`Brak danych EXP dla poziomu ${lvl}.`);
      }
    }

    const totalExp = remainingInCurrent + remainingFullLevels;
    const totalSeconds = Math.ceil(totalExp / expPerSecond);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    return {
      remainingInCurrent,
      totalExp,
      days,
      hours,
      minutes
    };
  }

  calcBtn?.addEventListener('click', () => {
    try {
      const currentLvl = parseInt(document.getElementById('currentLvl').value, 10);
      const targetLvl = parseInt(document.getElementById('targetLvl').value, 10);
      const expPerSec = parseFloat(document.getElementById('expPerSec').value);
      const expBar = parseFloat(document.getElementById('expBar').value) || 0;

      const expDatabase = typeof exp_data !== 'undefined' ? exp_data : (typeof EXP_TO_NEXT !== 'undefined' ? EXP_TO_NEXT : null);
      if (!expDatabase) {
        alert("Błąd: Nie załadowano bazy exp_data.js!");
        return;
      }

      const res = calculateTime(currentLvl, targetLvl, expPerSec, expBar, expDatabase);

      document.getElementById('currentLevelRemainingExp').innerText = Math.round(res.remainingInCurrent).toLocaleString('pl-PL');
      document.getElementById('expNeeded').innerText = Math.round(res.totalExp).toLocaleString('pl-PL');
      document.getElementById('timeToTarget').innerText = `${res.days} dni, ${res.hours} godzin, ${res.minutes} minut`;
    } catch (err) {
      alert(err.message);
    }
  });

  // ==========================================
  // 4B. OSOBNY SYMULATOR BOOSTÓW EXP
  // ==========================================
  function getAutomaticPremiumMultiplier(sumA, levelRange = '800+') {
    const points800Plus = [
      [0, 1.00],
      [50, 1.00],
      [80, 1.01],
      [100, 1.01],
      [150, 1.03],
      [165, 1.06],
      [200, 1.06],
      [215, 1.08],
      [250, 1.08],
      [265, 1.10],
      [300, 1.10],
      [350, 1.12],
      [365, 1.15],
      [400, 1.15],
      [465, 1.19],
      [515, 1.22],
      [565, 1.24],
      [600, 1.24],
      [615, 1.26],
      [665, 1.29],
      [715, 1.30],
      [765, 1.30]
    ];

    const pointsDefault = [
      [0, 1.00],
      [50, 1.00],
      [100, 1.01],
      [150, 1.03],
      [200, 1.06],
      [215, 1.08],
      [245, 1.08],
      [250, 1.08],
      [300, 1.10],
      [315, 1.12],
      [345, 1.12],
      [395, 1.15],
      [415, 1.17],
      [465, 1.19],
      [495, 1.19],
      [615, 1.26],
      [695, 1.29],
      [815, 1.30]
    ];

    const points = levelRange === '800+' ? points800Plus : pointsDefault;

    if (sumA <= points[0][0]) return points[0][1];
    if (sumA >= points[points.length - 1][0]) return points[points.length - 1][1];

    for (let i = 0; i < points.length - 1; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      if (sumA >= x0 && sumA <= x1) {
        const interpolated = y0 + ((sumA - x0) / (x1 - x0)) * (y1 - y0);
        return Math.min(1.30, Math.round(interpolated * 100) / 100);
      }
    }
    return 1.30;
  }

  function setupExclusiveCheckboxes(className) {
    const checkboxes = document.querySelectorAll(`.${className}`);
    checkboxes.forEach(chk => {
      chk.addEventListener('change', function() {
        if (this.checked) {
          checkboxes.forEach(other => {
            if (other !== this) other.checked = false;
          });
        }
        updateBoostCalculator();
      });
    });
  }

  setupExclusiveCheckboxes('ascension-seal-exclusive');
  setupExclusiveCheckboxes('tali-exclusive');
  setupExclusiveCheckboxes('bol-exclusive');
  setupExclusiveCheckboxes('ring-exclusive');
  setupExclusiveCheckboxes('pet-exclusive');

  function updateBoostCalculator() {
    const levelRangeEl = document.querySelector('input[name="levelRange"]:checked');
    const levelRange = levelRangeEl ? levelRangeEl.value : '800+';

    const goldLabelEl = document.getElementById('goldChannelLabelText');
    if (goldLabelEl) {
      if (levelRange === '1-400') {
        goldLabelEl.innerText = "Gold Channel Pass (3.33X)";
      } else if (levelRange === '400-800') {
        goldLabelEl.innerText = "Gold Channel Pass (2.00X)";
      } else {
        goldLabelEl.innerText = "Gold Channel Pass (+200%)";
      }
    }

    let sumGroupA = 0;
    const checkedA = document.querySelectorAll('#calcView .boost-chk:checked');
    checkedA.forEach(chk => {
      const val = parseInt(chk.value, 10);
      if (!isNaN(val)) {
        sumGroupA += val;
      }
    });

    const fereaCheck = document.getElementById('fereaPartyCheck');
    const fereaSelect = document.getElementById('fereaPartySelect');

    if (fereaCheck && fereaSelect) {
      fereaSelect.disabled = !fereaCheck.checked;
      if (fereaCheck.checked) {
        sumGroupA += parseInt(fereaSelect.value, 10) || 0;
      }
    }

    const selectedRing = document.querySelector('.ring-exclusive:checked');
    const selectedPet = document.querySelector('.pet-exclusive:checked');

    let extraComboBonus = 0;
    if (selectedRing && selectedPet) {
      const ringType = selectedRing.dataset.ringType;
      if (ringType === 'pink_brown') {
        extraComboBonus = 65;
      }
    }

    sumGroupA += extraComboBonus;

    const comboDisplayEl = document.getElementById('autoComboDisplay');
    if (comboDisplayEl) {
      comboDisplayEl.innerText = extraComboBonus > 0 ? `+${extraComboBonus}%` : '+0%';
    }

    const sumGroupAEl = document.getElementById('sumGroupAText');
    if (sumGroupAEl) {
      sumGroupAEl.innerText = `${sumGroupA}%`;
    }

    const totalGroupA = 100 + sumGroupA;

    let multiplierB = 1.0;

    const eventCheck = document.getElementById('boostEventCheck');
    if (eventCheck && eventCheck.checked) {
      multiplierB *= parseFloat(eventCheck.value);
    }

    const speedServerCheck = document.getElementById('boostSpeedServerCheck');
    if (speedServerCheck && speedServerCheck.checked) {
      multiplierB *= parseFloat(speedServerCheck.value);
    }

    const autoPremiumMult = getAutomaticPremiumMultiplier(sumGroupA, levelRange);
    multiplierB *= autoPremiumMult;

    const autoPremiumDisplayEl = document.getElementById('autoPremiumDisplay');
    if (autoPremiumDisplayEl) {
      autoPremiumDisplayEl.innerText = `${autoPremiumMult.toFixed(2)}X`;
    }

    const goldCheck = document.getElementById('boostGoldCheck');
    let goldBonusC = 0;

    if (goldCheck && goldCheck.checked) {
      if (levelRange === '1-400') {
        multiplierB *= 3.3333333;
      } else if (levelRange === '400-800') {
        multiplierB *= 2.0;
      } else {
        goldBonusC = 200;
      }
    }

    const sumGroupBEl = document.getElementById('sumGroupBText');
    if (sumGroupBEl) {
      sumGroupBEl.innerText = `${multiplierB.toFixed(2)}X`;
    }

    const subtotal = totalGroupA * multiplierB;
    const finalPercentage = subtotal + goldBonusC;

    const percentLabel = document.getElementById('boostTotalPercentage');
    if (percentLabel) {
      percentLabel.innerText = `Gaining ${Math.floor(finalPercentage)}% EXP out of Base EXP`;
    }

    const baseExpInput = document.getElementById('baseBoostExpInput');
    const baseExpSec = parseFloat(baseExpInput?.value) || 0;
    const resSecEl = document.getElementById('boostResultSec');

    if (baseExpSec > 0) {
      const boostedSec = baseExpSec * (finalPercentage / 100.0);
      if (resSecEl) resSecEl.innerText = Math.round(boostedSec).toLocaleString('pl-PL') + " EXP/s";
    } else {
      if (resSecEl) resSecEl.innerText = "-";
    }
  }

  const calcViewEl = document.getElementById('calcView');
  if (calcViewEl) {
    calcViewEl.addEventListener('change', (e) => {
      if (!e.target.classList.contains('ascension-seal-exclusive') &&
          !e.target.classList.contains('tali-exclusive') &&
          !e.target.classList.contains('bol-exclusive') &&
          !e.target.classList.contains('ring-exclusive') &&
          !e.target.classList.contains('pet-exclusive')) {
        updateBoostCalculator();
      }
    });
    calcViewEl.addEventListener('input', updateBoostCalculator);
  }

  updateBoostCalculator();

  // ==========================================
  // 5. BOSS TIMER LOGIKA
  // ==========================================
  let bossData = JSON.parse(localStorage.getItem('mu_boss_data') || '[]');
  const bossReadyEnteredAt = new Map();
  let editingBossId = null;

  function updateSystemClock() {
    const clockEl = document.getElementById('systemClock');
    if (clockEl) clockEl.innerText = new Date().toTimeString().split(' ')[0];
  }
  setInterval(updateSystemClock, 1000);
  updateSystemClock();

  function formatHM(dateObj) {
    const h = dateObj.getHours().toString().padStart(2, '0');
    const m = dateObj.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  }

  function saveBosses() {
    localStorage.setItem('mu_boss_data', JSON.stringify(bossData));
  }

  function parseBossHMInput(rawValue) {
    const parts = rawValue.trim().split(':');
    if (parts.length !== 2) {
      alert("Format czasu to H:M (np. 0:30 lub 1:15)!");
      return null;
    }

    const hStr = parts[0].trim();
    const mStr = parts[1].trim();
    if (!/^\d+$/.test(hStr) || !/^\d+$/.test(mStr)) {
      alert("Wpisz poprawny czas w formacie H:M!");
      return null;
    }

    const h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);

    if (isNaN(h) || isNaN(m) || h < 0 || m < 0 || m > 59 || (h === 0 && m === 0)) {
      alert("Wpisz poprawny czas w formacie H:M!");
      return null;
    }

    return { h, m };
  }

  function openBossEditModal(bossId) {
    const targetBoss = bossData.find(b => b.id === bossId);
    const modal = document.getElementById('bossEditModal');
    const metaEl = document.getElementById('bossEditMeta');
    const inputEl = document.getElementById('bossEditTimeInput');
    if (!targetBoss || !modal || !inputEl) return;

    editingBossId = bossId;
    if (metaEl) {
      metaEl.textContent = `${targetBoss.boss} • CH ${targetBoss.ch}`;
    }
    inputEl.value = '';
    modal.classList.remove('hidden');
    inputEl.focus();
    setTimeout(() => {
      if (editingBossId === bossId && !modal.classList.contains('hidden')) {
        inputEl.focus();
      }
    }, 0);
  }

  function closeBossEditModal() {
    const modal = document.getElementById('bossEditModal');
    const inputEl = document.getElementById('bossEditTimeInput');
    editingBossId = null;
    if (modal) modal.classList.add('hidden');
    if (inputEl) inputEl.value = '';
  }

  function submitBossEditModal() {
    if (!editingBossId) return;
    const targetBoss = bossData.find(b => b.id === editingBossId);
    if (!targetBoss) {
      closeBossEditModal();
      return;
    }

    const inputEl = document.getElementById('bossEditTimeInput');
    if (!inputEl) return;

    const parsed = parseBossHMInput(inputEl.value);
    if (!parsed) {
      inputEl.focus();
      return;
    }

    targetBoss.targetTime = new Date(Date.now() + (parsed.h * 3600 + parsed.m * 60) * 1000).toISOString();
    playedWarning.delete(targetBoss.id);
    playedReady.delete(targetBoss.id);
    bossReadyEnteredAt.delete(targetBoss.id);

    playSound('click');
    saveBosses();
    closeBossEditModal();
    renderBossTable();
  }

  document.getElementById('bossEditSaveBtn')?.addEventListener('click', submitBossEditModal);
  document.getElementById('bossEditCloseBtn')?.addEventListener('click', closeBossEditModal);
  document.getElementById('bossEditTimeInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitBossEditModal();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeBossEditModal();
    }
  });
  document.getElementById('bossEditModal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
      closeBossEditModal();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && editingBossId) {
      closeBossEditModal();
    }
  });

  document.getElementById('addBossBtn')?.addEventListener('click', () => {
    const bossSelect = document.getElementById('bossSelect');
    const bossChEl = document.getElementById('bossCh');
    const bossTimeEl = document.getElementById('bossTimeInput');

    if (!bossSelect || !bossChEl || !bossTimeEl) return;

    const boss = bossSelect.value;
    const ch = bossChEl.value.trim();

    if (!ch) {
      alert("Podaj numer CH!");
      return;
    }

    const parsed = parseBossHMInput(bossTimeEl.value);
    if (!parsed) return;

    const duplicate = bossData.some(b => b.boss === boss && String(b.ch) === ch);
    if (duplicate) {
      alert(`"${boss}" na CH ${ch} jest już na liście!`);
      return;
    }

    const targetDate = new Date(Date.now() + (parsed.h * 3600 + parsed.m * 60) * 1000);
    const internalId = 'boss_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    bossData.push({
      id: internalId,
      boss,
      ch,
      targetTime: targetDate.toISOString()
    });

    playSound('click');
    saveBosses();
    renderBossTable();
    bossTimeEl.value = '';
  });

  document.getElementById('bossTimeInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('addBossBtn')?.click();
    }
  });

  let lastBossTableSig = null;

  function renderBossTable() {
    bossData.sort((a, b) => new Date(a.targetTime) - new Date(b.targetTime));

    const countEl = document.getElementById('bossActiveCount');
    if (countEl) {
      countEl.textContent = `Aktywne: ${bossData.length}`;
    }

    const tbody = document.getElementById('bossTableBody');
    if (!tbody) return;

    if (bossData.length === 0) {
      if (lastBossTableSig !== 'empty') {
        tbody.innerHTML = `<tr><td colspan="6" class="boss-empty-cell">💀 Brak zaplanowanych bossów — wybierz bossa, kanał i wpisz czas powyżej.</td></tr>`;
        lastBossTableSig = 'empty';
      }
      return;
    }

    const now = new Date();
    const nowMs = now.getTime();
    const soundToggle = document.getElementById('bossSoundToggle');
    const isSoundEnabled = !soundToggle || soundToggle.checked;

    const computedRows = bossData.map((item) => {
      const tObj = new Date(item.targetTime);
      const secs = (tObj - now) / 1000;

      let remainsText = '';
      let statusClass = '';
      let rowStatusClass = '';
      let pillClass = 'time-normal';

      if (secs > 120) {
        bossReadyEnteredAt.delete(item.id);
        const mins = Math.ceil(secs / 60);
        remainsText = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} min`;
      } else if (secs > 0) {
        bossReadyEnteredAt.delete(item.id);
        remainsText = `${Math.floor(secs)} sek!`;
        statusClass = 'status-warning';
        rowStatusClass = 'boss-warning';
        pillClass = 'time-warning';

        if (!playedWarning.has(item.id)) {
          if (isSoundEnabled) playSound('warning');
          playedWarning.add(item.id);
        }
      } else {
        if (!bossReadyEnteredAt.has(item.id)) {
          bossReadyEnteredAt.set(item.id, nowMs);
        }
        const elapsedReadyMs = nowMs - bossReadyEnteredAt.get(item.id);
        const readyStageClass = elapsedReadyMs < 60000 ? 'ready-wave' : 'ready-settled';

        remainsText = 'READY!';
        statusClass = 'status-ready';
        rowStatusClass = `boss-ready ${readyStageClass}`;
        pillClass = 'time-ready';

        if (!playedReady.has(item.id)) {
          if (isSoundEnabled) playSound('ready');
          playedReady.add(item.id);
        }
      }

      return {
        item,
        tObj,
        timeText: formatHM(tObj),
        remainsText,
        statusClass,
        rowClassName: rowStatusClass,
        pillClassName: `boss-time-pill ${pillClass}`
      };
    });

    const tableSig = bossData.map(b => b.id).join('|');
    if (lastBossTableSig === tableSig && tbody.children.length === computedRows.length) {
      computedRows.forEach((rowInfo, index) => {
        const tr = tbody.children[index];
        if (!tr) return;
        tr.dataset.bossId = rowInfo.item.id;
        if (tr.className !== rowInfo.rowClassName) tr.className = rowInfo.rowClassName;

        const lpCell = tr.children[1];
        const timeCell = tr.children[2];
        const nameCell = tr.children[3];
        const chCell = tr.children[4];
        if (lpCell && lpCell.textContent !== String(index + 1)) lpCell.textContent = String(index + 1);
        if (timeCell && timeCell.textContent !== rowInfo.timeText) timeCell.textContent = rowInfo.timeText;
        if (nameCell && nameCell.className !== rowInfo.statusClass) nameCell.className = rowInfo.statusClass;
        if (chCell && chCell.className !== rowInfo.statusClass) chCell.className = rowInfo.statusClass;

        const pillEl = tr.querySelector('.boss-time-pill');
        if (pillEl) {
          if (pillEl.className !== rowInfo.pillClassName) pillEl.className = rowInfo.pillClassName;
          if (pillEl.textContent !== rowInfo.remainsText) pillEl.textContent = rowInfo.remainsText;
        }
      });
      return;
    }

    lastBossTableSig = tableSig;
    tbody.innerHTML = '';

    computedRows.forEach((rowInfo, index) => {
      const { item, timeText, remainsText, statusClass, rowClassName, pillClassName } = rowInfo;
      const tr = document.createElement('tr');
      tr.dataset.bossId = item.id;
      if (rowClassName) tr.className = rowClassName;

      tr.innerHTML = `
        <td style="text-align: center;"><button type="button" class="boss-delete-btn" title="Usuń bossa" aria-label="Usuń bossa">X</button></td>
        <td>${index + 1}</td>
        <td>${timeText}</td>
        <td class="${statusClass}">${escapeHTML(item.boss)}</td>
        <td class="${statusClass}">${renderChannelBadge(item.ch)}</td>
        <td><span class="${pillClassName}">${remainsText}</span></td>
      `;

      const deleteBtn = tr.querySelector('.boss-delete-btn');
      deleteBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        const bossId = tr.dataset.bossId;
        const target = bossData.find(b => b.id === bossId);
        const label = target ? `"${target.boss}" (CH ${target.ch})` : 'tego bossa';
        if (!confirm(`Czy na pewno chcesz usunąć ${label}?`)) return;

        bossData = bossData.filter(b => b.id !== bossId);
        playedWarning.delete(bossId);
        playedReady.delete(bossId);
        bossReadyEnteredAt.delete(bossId);
        if (editingBossId === bossId) closeBossEditModal();
        saveBosses();
        renderBossTable();
      });

      tr.addEventListener('click', (e) => {
        if (e.target.closest('.boss-delete-btn')) return;
        const bossId = tr.dataset.bossId;
        if (bossId) openBossEditModal(bossId);
      });

      tbody.appendChild(tr);
    });
  }

  setInterval(renderBossTable, 1000);
  renderBossTable();

  document.getElementById('clearAllBossesBtn')?.addEventListener('click', () => {
    if (bossData.length === 0) return;
    if (!confirm("Czy na pewno chcesz wyczyścić całą listę bossów?")) return;

    bossData = [];
    playedWarning.clear();
    playedReady.clear();
    bossReadyEnteredAt.clear();
    closeBossEditModal();
    saveBosses();
    renderBossTable();
  });

  // ==========================================
  // 6. WIELOKROTNE TIMERY (Z OCHRONĄ PRZED USYPIANIEM KART I AUTOSAVEM)
  // ==========================================
  let customTimers = [];
  try {
    const savedTimers = localStorage.getItem('mu_custom_timers');
    if (savedTimers) {
      customTimers = JSON.parse(savedTimers);
      const now = Date.now();
      customTimers.forEach(t => {
        if (t.isRunning && t.targetEndTime) {
          t.remainingSeconds = Math.max(0, Math.ceil((t.targetEndTime - now) / 1000));
          if (t.remainingSeconds === 0) {
            t.isRunning = false;
          }
        }
      });
    }
  } catch (e) {
    console.error("B\u0142\u0105d odczytu timer\u00f3w:", e);
    customTimers = [];
  }

  function saveCustomTimers() {
    try {
      localStorage.setItem('mu_custom_timers', JSON.stringify(customTimers));
    } catch (e) {
      console.error("B\u0142\u0105d zapisu timer\u00f3w:", e);
    }
  }

  document.getElementById('addCustomTimerBtn')?.addEventListener('click', () => {
    const labelInput = document.getElementById('customTimerLabel');
    const minInput = document.getElementById('customTimerMinutes');

    const label = labelInput ? labelInput.value.trim() || 'Timer' : 'Timer';
    const minutes = minInput ? parseInt(minInput.value, 10) || 10 : 10;
    const totalSec = Math.max(1, minutes * 60);

    customTimers.push({
      id: Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      label: label,
      totalSeconds: totalSec,
      remainingSeconds: totalSec,
      targetEndTime: Date.now() + totalSec * 1000,
      isRunning: true,
      hasPlayedAlert: false
    });

    if (labelInput) labelInput.value = '';
    playSound('click');
    saveCustomTimers();
    renderCustomTimers();
  });

  function renderCustomTimers() {
    const container = document.getElementById('activeTimersContainer');
    if (!container) return;

    container.innerHTML = '';

    customTimers.forEach(timer => {
      const card = document.createElement('div');
      card.className = `timer-card ${timer.remainingSeconds <= 0 ? 'finished' : ''}`;

      const m = String(Math.floor(timer.remainingSeconds / 60)).padStart(2, '0');
      const s = String(timer.remainingSeconds % 60).padStart(2, '0');

      card.innerHTML = `
        <div class="timer-card-title">${escapeHTML(timer.label)}</div>
        <div class="timer-card-time">${m}:${s}</div>
        <div class="timer-card-controls">
          <button class="btn-secondary toggle-btn">${timer.isRunning ? 'Pauza' : 'Start'}</button>
          <button class="btn-danger delete-btn">Usu\u0144</button>
        </div>
      `;

      card.querySelector('.toggle-btn').addEventListener('click', () => {
        if (timer.isRunning) {
          timer.isRunning = false;
          if (timer.targetEndTime) {
            timer.remainingSeconds = Math.max(0, Math.ceil((timer.targetEndTime - Date.now()) / 1000));
          }
        } else {
          if (timer.remainingSeconds <= 0) {
            timer.remainingSeconds = timer.totalSeconds || 600;
            timer.hasPlayedAlert = false;
          }
          timer.isRunning = true;
          timer.targetEndTime = Date.now() + timer.remainingSeconds * 1000;
        }
        saveCustomTimers();
        renderCustomTimers();
      });

      card.querySelector('.delete-btn').addEventListener('click', () => {
        customTimers = customTimers.filter(t => t.id !== timer.id);
        saveCustomTimers();
        renderCustomTimers();
      });

      container.appendChild(card);
    });
  }

  setInterval(() => {
    let changed = false;
    const now = Date.now();
    customTimers.forEach(timer => {
      if (timer.isRunning) {
        const left = Math.max(0, Math.ceil((timer.targetEndTime - now) / 1000));
        if (left !== timer.remainingSeconds) {
          timer.remainingSeconds = left;
          changed = true;
        }
        if (left === 0) {
          timer.isRunning = false;
          if (!timer.hasPlayedAlert) {
            playSound('ready');
            timer.hasPlayedAlert = true;
            saveCustomTimers();
          }
        }
      }
    });
    if (changed) renderCustomTimers();
  }, 1000);

  window.addEventListener('focus', () => {
    const now = Date.now();
    customTimers.forEach(timer => {
      if (timer.isRunning && timer.targetEndTime) {
        timer.remainingSeconds = Math.max(0, Math.ceil((timer.targetEndTime - now) / 1000));
        if (timer.remainingSeconds === 0) {
          timer.isRunning = false;
          if (!timer.hasPlayedAlert) {
            playSound('ready');
            timer.hasPlayedAlert = true;
          }
        }
      }
    });
    renderCustomTimers();
  });

  renderCustomTimers();

  // ==========================================
  // 7. SYSTEM CZASU (UTC / LOCAL), MAINTENANCE I EVENTY
  // ==========================================
  const DAY_MS = 24 * 60 * 60 * 1000;
  const TWO_WEEKS_MS = 14 * DAY_MS;
  const PL_WEEKDAYS_SHORT = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'];

  function pad2(num) {
    return String(Math.floor(num)).padStart(2, '0');
  }

  function formatCountdown(diffMs) {
    const totalSec = Math.max(0, Math.floor(diffMs / 1000));
    if (totalSec >= 86400) {
      const days = Math.floor(totalSec / 86400);
      const hrs = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      return `${days}d ${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
    }
    if (totalSec >= 3600) {
      const hrs = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
    }
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${pad2(mins)}:${pad2(secs)}`;
  }

  function formatLocalHM(date) {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function formatLocalDateShort(date) {
    return `${PL_WEEKDAYS_SHORT[date.getDay()]}, ${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}`;
  }

  function formatLocalDateTime(date) {
    return `${formatLocalDateShort(date)} ${formatLocalHM(date)}`;
  }

  function formatLocalWindow(startDate, endDate, endMinusOneMin = false) {
    const effectiveEnd = endMinusOneMin ? new Date(endDate.getTime() - 60000) : endDate;
    const sameLocalDay =
      startDate.getFullYear() === effectiveEnd.getFullYear() &&
      startDate.getMonth() === effectiveEnd.getMonth() &&
      startDate.getDate() === effectiveEnd.getDate();

    if (sameLocalDay) {
      return `${formatLocalDateShort(startDate)} • ${formatLocalHM(startDate)}–${formatLocalHM(effectiveEnd)}`;
    }
    return `${formatLocalDateTime(startDate)} – ${formatLocalDateTime(effectiveEnd)}`;
  }

  function getUserTimeZoneLabel() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
    } catch (_) {
      return 'Local';
    }
  }

  // --- KONFIGURACJA MAINTENANCE Z FIRESTORE ---
  let maintConfig = {
    mode: 'default',
    customStartIso: null,
    durationMinutes: 120,
    skippedStartIso: null
  };
  let maintAdminOpen = false;

  function getDefaultTuesdayWindow(refMs, durationMinutes, skippedStartIso) {
    const durationMs = Math.max(5, durationMinutes) * 60 * 1000;
    const refDate = new Date(refMs);
    const utcDay = refDate.getUTCDay(); // 0=Nd, 1=Pn, 2=Wt
    const baseTuesdayMs = Date.UTC(
      refDate.getUTCFullYear(),
      refDate.getUTCMonth(),
      refDate.getUTCDate() + (2 - utcDay),
      7, 0, 0, 0
    );

    let candidateStartMs = baseTuesdayMs;
    if (refMs >= candidateStartMs + durationMs) {
      candidateStartMs += 7 * DAY_MS;
    }

    if (skippedStartIso && new Date(candidateStartMs).toISOString() === skippedStartIso) {
      candidateStartMs += 7 * DAY_MS;
    }

    return {
      startDate: new Date(candidateStartMs),
      endDate: new Date(candidateStartMs + durationMs)
    };
  }

  function getMaintenanceState(now) {
    const nowMs = now.getTime();
    const durationMin = Math.max(5, Math.min(1440, parseInt(maintConfig.durationMinutes, 10) || 120));
    const durationMs = durationMin * 60 * 1000;

    if (maintConfig.mode === 'custom' && maintConfig.customStartIso) {
      const customStart = new Date(maintConfig.customStartIso);
      if (!isNaN(customStart.getTime())) {
        const customEnd = new Date(customStart.getTime() + durationMs);
        if (nowMs < customEnd.getTime()) {
          return {
            isActive: nowMs >= customStart.getTime(),
            startDate: customStart,
            endDate: customEnd,
            durationMinutes: durationMin,
            isCustom: true,
            skippedCurrentTuesday: false
          };
        }
      }
    }

    const defWindow = getDefaultTuesdayWindow(nowMs, durationMin, maintConfig.skippedStartIso);
    const unskippedWindow = getDefaultTuesdayWindow(nowMs, durationMin, null);
    const skippedCurrentTuesday = Boolean(
      maintConfig.skippedStartIso &&
      unskippedWindow.startDate.toISOString() === maintConfig.skippedStartIso
    );

    return {
      isActive: nowMs >= defWindow.startDate.getTime() && nowMs < defWindow.endDate.getTime(),
      startDate: defWindow.startDate,
      endDate: defWindow.endDate,
      durationMinutes: durationMin,
      isCustom: false,
      skippedCurrentTuesday
    };
  }

  function toLocalDatetimeInputValue(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function refreshMaintAdminState(user) {
    const toggleBtn = document.getElementById('maintAdminToggleBtn');
    const panel = document.getElementById('maintAdminPanel');
    const admin = isFaqAdmin(user);

    if (toggleBtn) {
      toggleBtn.classList.toggle('hidden', !admin);
    }
    if (!admin) {
      maintAdminOpen = false;
    }
    if (panel) {
      panel.classList.toggle('hidden', !(admin && maintAdminOpen));
    }
  }
  window.refreshMaintAdminState = refreshMaintAdminState;

  function syncMaintAdminFormInputs() {
    const modeBadge = document.getElementById('maintConfigModeBadge');
    const startInput = document.getElementById('maintCustomStartInput');
    const durInput = document.getElementById('maintDurationInput');
    const state = getMaintenanceState(new Date());

    if (durInput) {
      durInput.value = String(state.durationMinutes);
    }
    if (startInput && !startInput.matches(':focus')) {
      startInput.value = toLocalDatetimeInputValue(state.startDate);
    }
    if (modeBadge) {
      if (state.isCustom) {
        modeBadge.textContent = `Tryb: Własny (${state.durationMinutes} min)`;
      } else if (state.skippedCurrentTuesday) {
        modeBadge.textContent = 'Tryb: Pominięto najbliższy wtorek';
      } else {
        modeBadge.textContent = 'Tryb: Domyślny (Wt 07:00–09:00 UTC)';
      }
    }
  }

  document.getElementById('maintAdminToggleBtn')?.addEventListener('click', () => {
    if (!isFaqAdmin()) return;
    maintAdminOpen = !maintAdminOpen;
    const panel = document.getElementById('maintAdminPanel');
    if (panel) panel.classList.toggle('hidden', !maintAdminOpen);
    if (maintAdminOpen) syncMaintAdminFormInputs();
  });

  document.querySelectorAll('.maint-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const dur = btn.getAttribute('data-duration');
      const durInput = document.getElementById('maintDurationInput');
      if (durInput && dur) durInput.value = dur;
    });
  });

  async function saveMaintConfigToFirestore(newCfg) {
    if (!isFaqAdmin()) {
      alert('Brak uprawnień administratora do zmiany konfiguracji Maintenance.');
      return;
    }
    try {
      await setDoc(doc(db, 'serverConfig', 'maintenance'), {
        ...newCfg,
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser?.email || ''
      });
      playSound('click');
    } catch (err) {
      console.error('Błąd zapisu konfiguracji Maintenance:', err);
      alert('Nie udało się zapisać konfiguracji Maintenance w Firestore. Sprawdź reguły dostępu.');
    }
  }

  document.getElementById('maintAdminForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const startVal = document.getElementById('maintCustomStartInput')?.value;
    const durVal = parseInt(document.getElementById('maintDurationInput')?.value, 10) || 120;
    if (!startVal) {
      alert('Wybierz datę i godzinę startu Maintenance.');
      return;
    }
    const parsedStart = new Date(startVal);
    if (isNaN(parsedStart.getTime())) {
      alert('Nieprawidłowy format daty startu.');
      return;
    }
    await saveMaintConfigToFirestore({
      mode: 'custom',
      customStartIso: parsedStart.toISOString(),
      durationMinutes: Math.max(5, Math.min(1440, durVal)),
      skippedStartIso: null
    });
  });

  document.getElementById('maintSkipNextBtn')?.addEventListener('click', async () => {
    const nextTuesday = getDefaultTuesdayWindow(Date.now(), 120, null);
    const durVal = parseInt(document.getElementById('maintDurationInput')?.value, 10) || 120;
    await saveMaintConfigToFirestore({
      mode: 'default',
      customStartIso: null,
      durationMinutes: Math.max(5, Math.min(1440, durVal)),
      skippedStartIso: nextTuesday.startDate.toISOString()
    });
  });

  document.getElementById('maintResetDefaultBtn')?.addEventListener('click', async () => {
    await saveMaintConfigToFirestore({
      mode: 'default',
      customStartIso: null,
      durationMinutes: 120,
      skippedStartIso: null
    });
  });

  try {
    onSnapshot(doc(db, 'serverConfig', 'maintenance'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() || {};
        maintConfig = {
          mode: data.mode === 'custom' ? 'custom' : 'default',
          customStartIso: data.customStartIso || null,
          durationMinutes: parseInt(data.durationMinutes, 10) || 120,
          skippedStartIso: data.skippedStartIso || null
        };
      } else {
        maintConfig = { mode: 'default', customStartIso: null, durationMinutes: 120, skippedStartIso: null };
      }
      syncMaintAdminFormInputs();
      updateHomeWorldWidgets(new Date());
    }, (error) => {
      console.warn('Odczyt konfiguracji Maintenance (użyto harmonogramu domyślnego):', error?.code || error);
    });
  } catch (err) {
    console.warn('Inicjalizacja subskrypcji Maintenance:', err);
  }

  // --- SILNIK EVENTÓW CYKLICZNYCH: CASTLE SIEGE, ARCA WAR, CRYWOLF ---
  const CS_ANCHOR_START_MS = Date.UTC(2026, 11, 5, 20, 0, 0, 0); // 5 grudnia 2026, 20:00 UTC
  const CS_DURATION_MS = 90 * 60 * 1000;

  function getCastleSiegeState(now) {
    const nowMs = now.getTime();
    const cycleIdx = Math.ceil((nowMs - (CS_ANCHOR_START_MS + CS_DURATION_MS) + 1) / TWO_WEEKS_MS);
    const siegeStartMs = CS_ANCHOR_START_MS + cycleIdx * TWO_WEEKS_MS;
    const siegeEndMs = siegeStartMs + CS_DURATION_MS;
    const siegeDayStartMs = siegeStartMs - 20 * 3600 * 1000; // Sobota 00:00 UTC

    const phases = [
      {
        key: 'app',
        name: 'Application Period',
        startMs: siegeDayStartMs - 6 * DAY_MS,
        endMs: siegeDayStartMs - 2 * DAY_MS,
        displayStartMs: siegeDayStartMs - 6 * DAY_MS,
        displayEndMs: siegeDayStartMs - 2 * DAY_MS - 60000
      },
      {
        key: 'sign',
        name: 'Sign Registration',
        startMs: siegeDayStartMs - 2 * DAY_MS,
        endMs: siegeDayStartMs - 1 * DAY_MS + 12 * 3600 * 1000,
        displayStartMs: siegeDayStartMs - 2 * DAY_MS,
        displayEndMs: siegeDayStartMs - 1 * DAY_MS + 12 * 3600 * 1000
      },
      {
        key: 'ann',
        name: 'Announcement',
        startMs: siegeDayStartMs - 1 * DAY_MS + 12 * 3600 * 1000,
        endMs: siegeDayStartMs,
        displayStartMs: siegeDayStartMs - 1 * DAY_MS + 12 * 3600 * 1000 + 60000,
        displayEndMs: siegeDayStartMs
      },
      {
        key: 'prep',
        name: 'Preparation Period',
        startMs: siegeDayStartMs,
        endMs: siegeStartMs,
        displayStartMs: siegeDayStartMs,
        displayEndMs: siegeStartMs - 60000
      },
      {
        key: 'siege',
        name: 'Siege (Bitwa)',
        startMs: siegeStartMs,
        endMs: siegeEndMs,
        displayStartMs: siegeStartMs,
        displayEndMs: siegeEndMs
      }
    ];

    let currentPhase = phases.find(p => nowMs >= p.startMs && nowMs < p.endMs) || null;
    let phaseLabel = '';
    let phaseDiffMs = 0;

    if (currentPhase) {
      phaseLabel = currentPhase.name;
      phaseDiffMs = currentPhase.endMs - nowMs;
    } else {
      phaseLabel = 'Application Period';
      phaseDiffMs = phases[0].startMs - nowMs;
    }

    const isRunning = nowMs >= siegeStartMs && nowMs < siegeEndMs;
    const diffToStartMs = siegeStartMs - nowMs;
    const mainDiffMs = isRunning ? (siegeEndMs - nowMs) : diffToStartMs;
    const isAlert5Min = !isRunning && diffToStartMs > 0 && diffToStartMs <= 300000;

    return {
      key: 'cs',
      name: 'Castle Siege',
      map: 'Valley of Loren',
      icon: '👑',
      startDate: new Date(siegeStartMs),
      endDate: new Date(siegeEndMs),
      phases,
      currentPhase,
      phaseLabel,
      phaseDiffMs,
      isRunning,
      isAlert5Min,
      mainDiffMs
    };
  }

  function getArcaWarState(now) {
    const nowMs = now.getTime();
    const utcDay = now.getUTCDay(); // 6 = Sobota
    let satMidnightMs = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + (6 - utcDay),
      0, 0, 0, 0
    );

    const endOffsetMs = (16 * 60 + 58) * 60000; // 16:58 UTC
    if (nowMs >= satMidnightMs + endOffsetMs) {
      satMidnightMs += 7 * DAY_MS;
    }

    const m = (h, min) => satMidnightMs + (h * 60 + min) * 60000;
    const phases = [
      { key: 'gm_reg', name: 'Guild Master Registration', startMs: m(16, 0), endMs: m(16, 10) },
      { key: 'member_reg', name: 'Guildmate Registration', startMs: m(16, 10), endMs: m(16, 20) },
      { key: 'entrance', name: 'Entrance Waiting', startMs: m(16, 20), endMs: m(16, 23) },
      { key: 'wait', name: 'Waiting Before Start', startMs: m(16, 23), endMs: m(16, 28) },
      { key: 'battle', name: 'Arca War Progress', startMs: m(16, 28), endMs: m(16, 58) }
    ];

    const entranceStartMs = m(16, 20);
    const battleStartMs = m(16, 28);
    const battleEndMs = m(16, 58);

    const currentPhase = phases.find(p => nowMs >= p.startMs && nowMs < p.endMs) || null;
    const phaseKey = currentPhase ? currentPhase.key : 'idle';
    const phaseLabel = currentPhase ? currentPhase.name : 'Przed rejestracją (Sobota)';
    const phaseDiffMs = currentPhase ? (currentPhase.endMs - nowMs) : (phases[0].startMs - nowMs);

    const isRunning = nowMs >= battleStartMs && nowMs < battleEndMs;
    const diffToStartMs = battleStartMs - nowMs;
    const mainDiffMs = isRunning ? (battleEndMs - nowMs) : diffToStartMs;
    const isAlert5Min = !isRunning && diffToStartMs > 0 && diffToStartMs <= 300000;

    return {
      key: 'aw',
      name: 'Arca War',
      map: 'Acheron',
      icon: '🔥',
      entranceDate: new Date(entranceStartMs),
      startDate: new Date(battleStartMs),
      endDate: new Date(battleEndMs),
      phases,
      currentPhase,
      phaseKey,
      phaseLabel,
      phaseDiffMs,
      isRunning,
      isAlert5Min,
      mainDiffMs
    };
  }

  function getCrywolfState(now) {
    const nowMs = now.getTime();
    const utcDay = now.getUTCDay(); // 3 = Środa
    let wedMidnightMs = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + (3 - utcDay),
      0, 0, 0, 0
    );

    const startOffsetMs = (10 * 60 + 5) * 60000;   // 10:05 UTC
    const balgassOffsetMs = (10 * 60 + 15) * 60000; // 10:15 UTC (+10 min od startu)
    const endOffsetMs = (10 * 60 + 20) * 60000;   // 10:20 UTC (15 min walki)

    if (nowMs >= wedMidnightMs + endOffsetMs) {
      wedMidnightMs += 7 * DAY_MS;
    }

    const battleStartMs = wedMidnightMs + startOffsetMs;
    const balgassMs = wedMidnightMs + balgassOffsetMs;
    const battleEndMs = wedMidnightMs + endOffsetMs;

    const phases = [
      { key: 'cw_start', name: 'Start bitwy Crywolf', startMs: battleStartMs, endMs: balgassMs },
      { key: 'cw_balgass', name: 'Pojawienie się Balgassa (+10 min)', startMs: balgassMs, endMs: battleEndMs }
    ];

    const isRunning = nowMs >= battleStartMs && nowMs < battleEndMs;
    const diffToStartMs = battleStartMs - nowMs;
    const mainDiffMs = isRunning ? (battleEndMs - nowMs) : diffToStartMs;

    const isWarn10Min = !isRunning && diffToStartMs > 0 && diffToStartMs <= 600000;
    const isAlert5Min = !isRunning && diffToStartMs > 0 && diffToStartMs <= 300000;

    const balgassRemainingMs = isRunning ? Math.max(0, balgassMs - nowMs) : 0;
    const balgassSpawned = isRunning && nowMs >= balgassMs;

    let phaseLabel = 'Waiting for Start';
    let phaseDiffMs = 0;

    if (isRunning) {
      if (!balgassSpawned) {
        phaseLabel = 'Boss Respawn';
        phaseDiffMs = balgassRemainingMs;
      } else {
        phaseLabel = 'Balgass Active';
        phaseDiffMs = battleEndMs - nowMs;
      }
    }

    return {
      key: 'cw',
      name: 'Crywolf',
      map: 'Crywolf (Lv. 1000+)',
      icon: '🐺',
      startDate: new Date(battleStartMs),
      balgassDate: new Date(balgassMs),
      endDate: new Date(battleEndMs),
      phases,
      phaseLabel,
      phaseDiffMs,
      balgassRemainingMs,
      balgassSpawned,
      isRunning,
      isWarn10Min,
      isAlert5Min,
      mainDiffMs
    };
  }

  // --- HARMONOGRAM BC / DS / CC + WSPÓLNE LIVE ---
  const eventsData = {
    bc: {
      name: "Blood Castle",
      icon: "🏰",
      tbodyId: "bcTableBody",
      times: ["00:10", "00:40", "01:10", "01:40", "02:10", "02:40", "03:10", "03:40", "05:10", "07:10", "09:10", "11:10", "13:10", "15:10", "17:10", "19:10", "21:10", "21:40", "22:10", "22:40", "23:10"]
    },
    ds: {
      name: "Devil Square",
      icon: "😈",
      tbodyId: "dsTableBody",
      times: ["00:20", "00:50", "01:20", "01:50", "02:20", "02:50", "03:20", "03:50", "05:20", "07:20", "09:20", "11:20", "13:20", "15:20", "17:20", "19:20", "21:20", "21:50", "22:20", "22:50", "23:20"]
    },
    cc: {
      name: "Chaos Castle",
      icon: "⚔️",
      tbodyId: "ccTableBody",
      times: ["01:00", "15:00", "17:00", "19:00", "21:00", "23:00"]
    }
  };

  function getEventTimes(timeStr, now = new Date()) {
    const [h, m] = timeStr.split(':').map(Number);
    let startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), h, m, 0, 0));
    let entryDate = new Date(startDate.getTime() - 5 * 60 * 1000);

    if (startDate < now) {
      startDate = new Date(startDate.getTime() + DAY_MS);
      entryDate = new Date(entryDate.getTime() + DAY_MS);
    }

    return { entryDate, startDate };
  }

  function getLocalEntryTimeStr(timeStr) {
    const [h, m] = timeStr.split(':').map(Number);
    const now = new Date();
    const eventDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), h, m, 0, 0));
    eventDate.setMinutes(eventDate.getMinutes() - 5);
    return formatLocalHM(eventDate);
  }

  function buildUnifiedLiveEvents(now) {
    const nowMs = now.getTime();
    const items = [];

    Object.keys(eventsData).forEach(key => {
      const ev = eventsData[key];
      ev.times.forEach(utcTime => {
        const { entryDate, startDate } = getEventTimes(utcTime, now);
        const isOpen = nowMs >= entryDate.getTime() && nowMs < startDate.getTime();
        const diffMs = isOpen ? (startDate.getTime() - nowMs) : (entryDate.getTime() - nowMs);

        items.push({
          typeKey: key,
          name: ev.name,
          icon: ev.icon,
          utcTime,
          localLabel: getLocalEntryTimeStr(utcTime),
          isDaily: true,
          isOpen,
          isRunning: false,
          isAlert5Min: isOpen,
          diffMs,
          sortGroup: isOpen ? 0 : 1,
          sortTime: diffMs,
          alertUniqueKey: `${key}_${utcTime}_${startDate.toISOString().slice(0, 10)}`
        });
      });
    });

    const majorStates = [
      getArcaWarState(now),
      getCastleSiegeState(now),
      getCrywolfState(now)
    ];

    majorStates.forEach(st => {
      if (st.key === 'aw') {
        const entranceMs = st.entranceDate.getTime();
        const entranceEndMs = entranceMs + 3 * 60000;

        if (nowMs >= entranceEndMs) {
          return;
        }

        const isEntranceOpen = nowMs >= entranceMs && nowMs < entranceEndMs;
        const diffMs = isEntranceOpen ? (entranceEndMs - nowMs) : (entranceMs - nowMs);
        const moreThanDay = diffMs >= DAY_MS;

        items.push({
          typeKey: st.key,
          name: st.name,
          icon: st.icon,
          utcTime: null,
          localLabel: moreThanDay ? formatLocalDateTime(st.entranceDate) : formatLocalHM(st.entranceDate),
          customVerb: 'Wejście',
          isDaily: false,
          isOpen: isEntranceOpen,
          isRunning: false,
          isAlert5Min: isEntranceOpen,
          diffMs,
          sortGroup: isEntranceOpen ? 0 : 1,
          sortTime: diffMs,
          alertUniqueKey: `${st.key}_entrance_${st.entranceDate.toISOString()}`
        });
        return;
      }

      if (st.key === 'cs') {
        const nextSiegeStartMs = st.isRunning
          ? (st.startDate.getTime() + TWO_WEEKS_MS)
          : st.startDate.getTime();
        const diffMs = Math.max(0, nextSiegeStartMs - nowMs);
        const isAlert5Min = diffMs > 0 && diffMs <= 300000;
        const moreThanDay = diffMs >= DAY_MS;

        items.push({
          typeKey: st.key,
          name: st.name,
          icon: st.icon,
          utcTime: null,
          localLabel: moreThanDay
            ? formatLocalDateTime(new Date(nextSiegeStartMs))
            : formatLocalHM(new Date(nextSiegeStartMs)),
          isDaily: false,
          isOpen: false,
          isRunning: false,
          isAlert5Min,
          diffMs,
          sortGroup: isAlert5Min ? 0 : 1,
          sortTime: diffMs,
          alertUniqueKey: `${st.key}_${new Date(nextSiegeStartMs).toISOString()}`
        });
        return;
      }
      if (st.key === 'cw') {
        const startMs = st.startDate.getTime();
        if (nowMs >= startMs) {
          return;
        }

        const diffMs = startMs - nowMs;
        const isAlert5Min = diffMs > 0 && diffMs <= 300000;
        const moreThanDay = diffMs >= DAY_MS;

        items.push({
          typeKey: st.key,
          name: st.name,
          icon: st.icon,
          utcTime: null,
          localLabel: moreThanDay ? formatLocalDateTime(st.startDate) : formatLocalHM(st.startDate),
          isDaily: false,
          isOpen: false,
          isRunning: false,
          isAlert5Min,
          diffMs,
          sortGroup: isAlert5Min ? 0 : 1,
          sortTime: diffMs,
          alertUniqueKey: `${st.key}_start_${st.startDate.toISOString()}`
        });
        return;
      }
      const diffMs = st.mainDiffMs;
      const isUrgent = st.isRunning || st.isAlert5Min;
      const moreThanDay = diffMs >= DAY_MS;

      items.push({
        typeKey: st.key,
        name: st.name,
        icon: st.icon,
        utcTime: null,
        localLabel: moreThanDay ? formatLocalDateTime(st.startDate) : formatLocalHM(st.startDate),
        isDaily: false,
        isOpen: false,
        isRunning: st.isRunning,
        isAlert5Min: st.isAlert5Min,
        diffMs,
        sortGroup: isUrgent ? 0 : 1,
        sortTime: diffMs,
        alertUniqueKey: `${st.key}_${st.startDate.toISOString()}`
      });
    });

    items.sort((a, b) => {
      if (a.sortGroup !== b.sortGroup) return a.sortGroup - b.sortGroup;
      return a.sortTime - b.sortTime;
    });

    return { items, majorStates };
  }

  function renderTables(allUpcoming) {
    Object.keys(eventsData).forEach(key => {
      const ev = eventsData[key];
      const tbody = document.getElementById(ev.tbodyId);
      if (!tbody) return;

      const activeEventForType = allUpcoming.find(u => u.typeKey === key);

      tbody.innerHTML = '';
      ev.times.forEach((utcTime, idx) => {
        const isCurrent = activeEventForType && activeEventForType.utcTime === utcTime;
        const row = document.createElement('tr');
        if (isCurrent) row.className = 'row-next-event';

        let statusBadge = '<span style="opacity: 0.6;">Planowany</span>';
        if (isCurrent) {
          statusBadge = activeEventForType.isOpen
            ? '<span class="status-badge-next" style="background: #e74c3c;">OTWARTY!</span>'
            : '<span class="status-badge-next">NAJBLIŻSZY</span>';
        }

        row.innerHTML = `
          <td>${idx + 1}</td>
          <td><strong class="time-text">${getLocalEntryTimeStr(utcTime)}</strong></td>
          <td>${statusBadge}</td>
        `;
        tbody.appendChild(row);
      });
    });
  }

  function renderMajorEventTables(now) {
    const nowMs = now.getTime();

    const awState = getArcaWarState(now);
    const awBody = document.getElementById('awTableBody');
    const awMeta = document.getElementById('awScheduleMeta');
    if (awMeta) {
      awMeta.textContent = `Acheron • Najbliższa sobota: ${formatLocalDateShort(awState.startDate)} • Walka 30 min (Local Time)`;
    }
    if (awBody) {
      awBody.innerHTML = awState.phases.map(p => {
        const isCurrent = nowMs >= p.startMs && nowMs < p.endMs;
        const isPast = nowMs >= p.endMs;
        const windowStr = `${formatLocalHM(new Date(p.startMs))}–${formatLocalHM(new Date(p.endMs))}`;
        let statusHtml = `Za ${formatCountdown(p.startMs - nowMs)}`;
        let rowClass = '';

        if (isCurrent) {
          rowClass = p.key === 'battle' ? 'row-open' : 'row-active-phase';
          const badgeCls = p.key === 'battle' ? 'event-phase-badge-running' : 'event-phase-badge-active';
          const badgeTxt = p.key === 'battle' ? 'TRWA WALKA' : 'AKTYWNA FAZA';
          statusHtml = `<span class="${badgeCls}">${badgeTxt}</span> ${formatCountdown(p.endMs - nowMs)}`;
        } else if (isPast) {
          statusHtml = '<span style="opacity:0.55;">Zakończona</span>';
        }

        return `
          <tr class="${rowClass}">
            <td>${p.name}</td>
            <td><strong>${windowStr}</strong></td>
            <td>${statusHtml}</td>
          </tr>
        `;
      }).join('');
    }

    const csState = getCastleSiegeState(now);
    const csBody = document.getElementById('csTableBody');
    const csMeta = document.getElementById('csScheduleMeta');
    if (csMeta) {
      csMeta.textContent = `Valley of Loren • Cykl 14-dniowy • Bitwa: ${formatLocalDateTime(csState.startDate)}–${formatLocalHM(csState.endDate)} (Local Time)`;
    }
    if (csBody) {
      csBody.innerHTML = csState.phases.map(p => {
        const isCurrent = nowMs >= p.startMs && nowMs < p.endMs;
        const isPast = nowMs >= p.endMs;
        const termStr = formatLocalWindow(new Date(p.displayStartMs), new Date(p.displayEndMs), false);
        let statusHtml = `Za ${formatCountdown(p.startMs - nowMs)}`;
        let rowClass = '';

        if (isCurrent) {
          rowClass = p.key === 'siege' ? 'row-open' : 'row-active-phase';
          const badgeCls = p.key === 'siege' ? 'event-phase-badge-running' : 'event-phase-badge-active';
          const badgeTxt = p.key === 'siege' ? 'TRWA SIEGE' : 'TRWA';
          statusHtml = `<span class="${badgeCls}">${badgeTxt}</span> ${formatCountdown(p.endMs - nowMs)}`;
        } else if (isPast) {
          statusHtml = '<span style="opacity:0.55;">Zakończona</span>';
        }

        return `
          <tr class="${rowClass}">
            <td>${p.name}</td>
            <td><strong>${termStr}</strong></td>
            <td>${statusHtml}</td>
          </tr>
        `;
      }).join('');
    }

    const cwState = getCrywolfState(now);
    const cwBody = document.getElementById('cwTableBody');
    const cwMeta = document.getElementById('cwScheduleMeta');
    if (cwMeta) {
      cwMeta.textContent = `Crywolf • Najbliższa środa: ${formatLocalDateShort(cwState.startDate)} • Lv. 1000+ • 15 min (Local Time)`;
    }
    if (cwBody) {
      const cwRows = [
        {
          name: 'Start bitwy Crywolf',
          date: cwState.startDate,
          active: nowMs >= cwState.startDate.getTime() && nowMs < cwState.balgassDate.getTime(),
          done: nowMs >= cwState.balgassDate.getTime(),
          endMs: cwState.balgassDate.getTime()
        },
        {
          name: 'Pojawienie się Balgassa (+10 min)',
          date: cwState.balgassDate,
          active: nowMs >= cwState.balgassDate.getTime() && nowMs < cwState.endDate.getTime(),
          done: nowMs >= cwState.endDate.getTime(),
          endMs: cwState.endDate.getTime()
        },
        {
          name: 'Zakończenie eventu (+15 min)',
          date: cwState.endDate,
          active: false,
          done: nowMs >= cwState.endDate.getTime(),
          endMs: cwState.endDate.getTime()
        }
      ];

      cwBody.innerHTML = cwRows.map(r => {
        let statusHtml = `Za ${formatCountdown(r.date.getTime() - nowMs)}`;
        let rowClass = '';
        if (r.active) {
          rowClass = 'row-open';
          statusHtml = `<span class="event-phase-badge-running">TRWA</span> ${formatCountdown(r.endMs - nowMs)}`;
        } else if (r.done) {
          statusHtml = '<span style="opacity:0.55;">Zakończony</span>';
        }
        return `
          <tr class="${rowClass}">
            <td>${r.name}</td>
            <td><strong>${formatLocalDateTime(r.date)}</strong></td>
            <td>${statusHtml}</td>
          </tr>
        `;
      }).join('');
    }
  }

  const eventAlertPlayed = new Set();
  const awGuildmateAlertPlayed = new Set();
  const csWarn10MinAlertPlayed = new Set();
  const cwWarn10MinAlertPlayed = new Set();
  const cwBalgassBossAlertPlayed = new Set();

  function process5MinEventAlerts(items, majorStates = []) {
    const nowMs = Date.now();
    const soundToggle = document.getElementById('eventSoundToggle');
    if (!soundToggle || !soundToggle.checked) return;

    items.forEach(item => {
      if (item.typeKey === 'cs') return;

      if (item.isAlert5Min) {
        if (!eventAlertPlayed.has(item.alertUniqueKey)) {
          eventSound.currentTime = 0;
          eventSound.play().catch(() => {});
          eventAlertPlayed.add(item.alertUniqueKey);
        }
      } else {
        eventAlertPlayed.delete(item.alertUniqueKey);
      }
    });

    // Crywolf: 10 min przed startem dźwięk eventu, a w 10. minucie walki dźwięk jak przy 2 min na bossie
    const cwState = majorStates.find(st => st.key === 'cw');
    if (cwState) {
      const cwCycleId = cwState.startDate ? cwState.startDate.toISOString() : 'default';
      const isCwWarn10Min = !cwState.isRunning && cwState.mainDiffMs > 0 && cwState.mainDiffMs <= 600000;
      const cw10Key = `cw_warn_10min_${cwCycleId}`;

      if (isCwWarn10Min) {
        if (!cwWarn10MinAlertPlayed.has(cw10Key)) {
          eventSound.currentTime = 0;
          eventSound.play().catch(() => {});
          cwWarn10MinAlertPlayed.add(cw10Key);
        }
      } else {
        cwWarn10MinAlertPlayed.delete(cw10Key);
      }

      const balgassKey = `cw_balgass_${cwCycleId}`;
      const balgassSpawnedNow = cwState.isRunning && nowMs >= cwState.balgassDate.getTime();
      const bossSoundToggle = document.getElementById('bossSoundToggle');
      const isBossSoundOn = !bossSoundToggle || bossSoundToggle.checked;

      if (balgassSpawnedNow && isBossSoundOn) {
        if (!cwBalgassBossAlertPlayed.has(balgassKey)) {
          playSound('warning');
          cwBalgassBossAlertPlayed.add(balgassKey);
        }
      } else if (!cwState.isRunning) {
        cwBalgassBossAlertPlayed.delete(balgassKey);
      }
    }

    // Dźwięk eventowy przy starcie Guildmate Registration w Arca War
    const awState = majorStates.find(st => st.key === 'aw');
    if (awState) {
      const gmKey = `aw_member_reg_${awState.startDate.toISOString()}`;
      if (awState.phaseKey === 'member_reg') {
        if (!awGuildmateAlertPlayed.has(gmKey)) {
          eventSound.currentTime = 0;
          eventSound.play().catch(() => {});
          awGuildmateAlertPlayed.add(gmKey);
        }
      } else {
        awGuildmateAlertPlayed.delete(gmKey);
      }
    }

    // Dźwięk eventowy 10 min przed startem Castle Siege
    const csState = majorStates.find(st => st.key === 'cs');
    if (csState) {
      const csKey = `cs_warn_10min_${csState.startDate ? csState.startDate.toISOString() : 'default'}`;
      const isCsWarn10Min = !csState.isRunning && csState.mainDiffMs > 0 && csState.mainDiffMs <= 600000;
      if (isCsWarn10Min) {
        if (!csWarn10MinAlertPlayed.has(csKey)) {
          eventSound.currentTime = 0;
          eventSound.play().catch(() => {});
          csWarn10MinAlertPlayed.add(csKey);
        }
      } else {
        csWarn10MinAlertPlayed.delete(csKey);
      }
    }
  }

  function formatLiveCardTimerHtml(item) {
    const formatted = formatCountdown(item.diffMs);
    if (item.isOpen) {
      return `<div class="event-card-timer-box"><span class="open-label">OTWARTE!</span><span class="event-card-timer">${formatted}</span></div>`;
    }
    if (item.isRunning) {
      return `<div class="event-card-timer-box"><span class="open-label">TRWA! KONIEC ZA</span><span class="event-card-timer">${formatted}</span></div>`;
    }
    if (item.isAlert5Min) {
      return `<div class="event-card-timer-box"><span class="open-label">START ZA &lt; 5 MIN!</span><span class="event-card-timer">${formatted}</span></div>`;
    }
    return `<div class="event-card-timer">${formatted}</div>`;
  }

  let lastEventsLiveSig = null;

  function updateEventsSystem(now = new Date(), precomputedItems = null) {
    const items = precomputedItems || buildUnifiedLiveEvents(now).items;
    const top5 = items.slice(0, 5);
    const nowMs = now.getTime();

    const gridContainer = document.getElementById('upcomingEventsList');
    if (gridContainer) {
      const liveSig = top5.map(i => i.alertUniqueKey).join('|');
      const canPatchInPlace = lastEventsLiveSig === liveSig && gridContainer.children.length === top5.length;

      if (canPatchInPlace) {
        top5.forEach((item, idx) => {
          const card = gridContainer.children[idx];
          if (!card) return;
          const isPulsing = item.isOpen || item.isRunning || item.isAlert5Min;
          const nextClass = `event-card ${isPulsing ? 'open-now' : ''}`;
          if (card.className !== nextClass) card.className = nextClass;

          const timerSlot = card.querySelector('.live-timer-slot');
          if (timerSlot) {
            const nextTimerHtml = formatLiveCardTimerHtml(item);
            if (timerSlot.innerHTML !== nextTimerHtml) timerSlot.innerHTML = nextTimerHtml;
          }

          const timeVerb = item.customVerb || (item.isDaily ? 'Wejście' : (item.isRunning ? 'Koniec' : 'Start'));
          const rightTime = item.isRunning && !item.isDaily
            ? formatLocalHM(new Date(nowMs + item.diffMs))
            : item.localLabel;
          const localTimeEl = card.querySelector('.event-card-localtime');
          const nextLocalHtml = `${timeVerb}: <strong>${rightTime}</strong>`;
          if (localTimeEl && localTimeEl.innerHTML !== nextLocalHtml) localTimeEl.innerHTML = nextLocalHtml;
        });
      } else {
        lastEventsLiveSig = liveSig;
        gridContainer.innerHTML = '';

        top5.forEach((item) => {
          const isPulsing = item.isOpen || item.isRunning || item.isAlert5Min;
          const card = document.createElement('div');
          card.className = `event-card ${isPulsing ? 'open-now' : ''}`;
          const timeVerb = item.customVerb || (item.isDaily ? 'Wejście' : (item.isRunning ? 'Koniec' : 'Start'));
          const rightTime = item.isRunning && !item.isDaily
            ? formatLocalHM(new Date(nowMs + item.diffMs))
            : item.localLabel;

          card.innerHTML = `
            <div class="event-card-name">
              <span class="home-live-name-row">
                <span class="home-live-icon">${item.icon || '📅'}</span>
                <span>${item.name}</span>
              </span>
            </div>
            <div class="live-timer-slot">${formatLiveCardTimerHtml(item)}</div>
            <div class="event-card-localtime">${timeVerb}: <strong>${rightTime}</strong></div>
          `;
          gridContainer.appendChild(card);
        });
      }
    }

    renderTables(items.filter(i => i.isDaily));
    renderMajorEventTables(now);
  }

  function activateEventSubTab(tabKey) {
    document.querySelectorAll('.event-tab-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-tab') === tabKey);
    });
    document.querySelectorAll('.event-tab-content').forEach(box => {
      const isMatch = box.id === 'tab-' + tabKey;
      box.style.display = isMatch ? 'block' : 'none';
      box.classList.toggle('active', isMatch);
    });
  }

  document.addEventListener('click', function(e) {
    const btn = e.target.closest('.event-tab-btn');
    if (btn) {
      activateEventSubTab(btn.getAttribute('data-tab'));
    }
  });

  // ==========================================
  // 8. WIDŻETY NA HOME (LIVE, ZEGARY, MAINTENANCE, CS/AW/CW)
  // ==========================================
  let lastMajorSig = null;
  let lastHomeQuickSig = null;

  function updateHomeWorldWidgets(now = new Date(), majorStates = null) {
    const utcClockEl = document.getElementById('homeUtcClock');
    const utcDateEl = document.getElementById('homeUtcDate');
    const localClockEl = document.getElementById('homeLocalClock');
    const localDateEl = document.getElementById('homeLocalDate');
    const localZoneTagEl = document.getElementById('homeLocalZoneTag');

    if (utcClockEl) {
      utcClockEl.textContent = `${pad2(now.getUTCHours())}:${pad2(now.getUTCMinutes())}:${pad2(now.getUTCSeconds())}`;
    }
    if (utcDateEl) {
      utcDateEl.textContent = `${PL_WEEKDAYS_SHORT[now.getUTCDay()]}, ${pad2(now.getUTCDate())}.${pad2(now.getUTCMonth() + 1)}.${now.getUTCFullYear()} UTC`;
    }
    if (localClockEl) {
      localClockEl.textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
    }
    if (localDateEl) {
      localDateEl.textContent = `${formatLocalDateShort(now)}.${now.getFullYear()}`;
    }
    if (localZoneTagEl) {
      localZoneTagEl.textContent = `LOCAL TIME (${getUserTimeZoneLabel()})`;
    }

    const maint = getMaintenanceState(now);
    const statusCard = document.getElementById('serverStatusCard');
    const statusCapsule = document.getElementById('serverStatusCapsule');
    const maintLabel = document.getElementById('serverMaintLabel');
    const maintWindow = document.getElementById('serverMaintWindow');
    const maintTimerLabel = document.getElementById('serverMaintTimerLabel');
    const maintTimer = document.getElementById('serverMaintTimer');

    if (statusCard && statusCapsule) {
      statusCard.classList.toggle('status-maintenance', maint.isActive);
      statusCard.classList.toggle('status-online', !maint.isActive);
      statusCapsule.classList.toggle('capsule-maintenance', maint.isActive);
      statusCapsule.classList.toggle('capsule-online', !maint.isActive);
      statusCapsule.textContent = maint.isActive ? 'MAINTENANCE W TOKU' : 'GMO SERVER ONLINE';
    }

    if (maintLabel && maintWindow && maintTimerLabel && maintTimer) {
      if (maint.isActive) {
        maintLabel.textContent = 'Przerwa techniczna trwa do (Local Time):';
        maintWindow.textContent = formatLocalWindow(maint.startDate, maint.endDate, false);
        maintTimerLabel.textContent = 'Koniec za';
        maintTimer.textContent = formatCountdown(maint.endDate.getTime() - now.getTime());
      } else {
        maintLabel.textContent = maint.isCustom
          ? 'Zaplanowane Maintenance (własny termin):'
          : 'Najbliższe Maintenance (Local Time):';
        maintWindow.textContent = formatLocalWindow(maint.startDate, maint.endDate, false);
        maintTimerLabel.textContent = 'Maintenance za';
        maintTimer.textContent = formatCountdown(maint.startDate.getTime() - now.getTime());
      }
    }

    const majorContainer = document.getElementById('homeMajorEventsGrid');
    if (majorContainer) {
      const states = majorStates || [
        getCastleSiegeState(now),
        getArcaWarState(now),
        getCrywolfState(now)
      ];
      const ordered = [
        states.find(s => s.key === 'cs'),
        states.find(s => s.key === 'aw'),
        states.find(s => s.key === 'cw')
      ].filter(Boolean);

      const isLoggedIn = (auth && auth.currentUser) || localStorage.getItem("mu_logged_in") === "true";
      const majorSig = ordered.map(s => s.key).join('|');
      const canPatchMajor = lastMajorSig === majorSig && majorContainer.children.length === ordered.length;

      if (!canPatchMajor) {
        lastMajorSig = majorSig;
        majorContainer.innerHTML = ordered.map(st => `
          <div class="major-event-card major-${st.key}" data-major-key="${st.key}">
            <div class="major-card-top">
              <div class="major-card-title-wrap">
                <span class="major-card-icon">${st.icon}</span>
                <div>
                  <div class="major-card-name">${st.name}</div>
                  <div class="major-card-map">${st.map}</div>
                </div>
              </div>
              <div class="major-card-main-timer"></div>
            </div>
            <div class="cw-balgass-row"></div>
            <div class="major-card-bottom">
              <div class="major-phase-pill"></div>
              <div class="major-local-start"></div>
            </div>
          </div>
        `).join('');
      }

      ordered.forEach((st, idx) => {
        const card = majorContainer.children[idx];
        if (!card) return;

        const isWarn10Min =
          (st.key === 'cs' || st.key === 'cw') &&
          !st.isRunning &&
          st.mainDiffMs > 0 &&
          st.mainDiffMs <= 600000;

        const clsList = ['major-event-card', `major-${st.key}`];
        if (isLoggedIn) clsList.push('major-event-clickable');

        if (st.key === 'aw') {
          if (st.phaseKey === 'gm_reg') clsList.push('aw-phase-gm');
          else if (st.phaseKey === 'member_reg') clsList.push('aw-phase-guildmate');
          else if (st.phaseKey === 'entrance') clsList.push('aw-phase-entrance');
          else if (st.phaseKey === 'wait') clsList.push('aw-phase-waiting');
          else if (st.phaseKey === 'battle') clsList.push('aw-phase-battle');
        } else if (st.key === 'cs') {
          if (st.isRunning) clsList.push('major-running');
          else if (isWarn10Min) clsList.push('cs-warn-10min');
        } else if (st.key === 'cw') {
          if (st.isRunning) clsList.push('major-running');
          else if (isWarn10Min) clsList.push('cw-warn-10min');
        } else {
          if (st.isRunning) clsList.push('major-running');
          else if (st.isAlert5Min) clsList.push('major-alert-5min');
        }

        const nextCls = clsList.join(' ');
        if (card.className !== nextCls) card.className = nextCls;

        if (isLoggedIn) {
          if (!card.onclick) card.onclick = () => window.openMajorEventTab(st.key);
        } else if (card.onclick) {
          card.onclick = null;
        }

        const mainTimerPrefix = st.isRunning
          ? 'Koniec za '
          : (isWarn10Min ? 'Start za ' : (st.isAlert5Min ? 'ZA < 5 MIN! ' : ''));
        const mainTimerStr = `${mainTimerPrefix}${formatCountdown(st.mainDiffMs)}`;
        const rightTimeLabel = st.isRunning
          ? `Koniec: <strong>${formatLocalHM(st.endDate)}</strong>`
          : `Start: <strong>${formatLocalDateTime(st.startDate)}</strong>`;

        const phaseMiniStr = (!st.isRunning && st.key !== 'cw' && st.phaseDiffMs > 0)
          ? ` <span class="major-phase-mini">(${formatCountdown(st.phaseDiffMs)})</span>`
          : '';
        const phaseHtml = `<span>Faza:</span> <strong>${st.phaseLabel}</strong>${phaseMiniStr}`;

        const mainTimerEl = card.querySelector('.major-card-main-timer');
        if (mainTimerEl && mainTimerEl.textContent !== mainTimerStr) mainTimerEl.textContent = mainTimerStr;

        const phasePillEl = card.querySelector('.major-phase-pill');
        if (phasePillEl && phasePillEl.innerHTML !== phaseHtml) phasePillEl.innerHTML = phaseHtml;

        const localStartEl = card.querySelector('.major-local-start');
        if (localStartEl && localStartEl.innerHTML !== rightTimeLabel) localStartEl.innerHTML = rightTimeLabel;

        const balgassRowEl = card.querySelector('.cw-balgass-row');
        if (balgassRowEl) {
          if (st.key === 'cw' && st.isRunning) {
            const balgassLeftMs = Math.max(0, st.balgassDate.getTime() - now.getTime());
            const elapsedSinceSpawnSec = balgassLeftMs === 0
              ? Math.floor((now.getTime() - st.balgassDate.getTime()) / 1000)
              : -1;
            const isSpawnBannerVisible = balgassLeftMs === 0 && elapsedSinceSpawnSec >= 0 && elapsedSinceSpawnSec < 5;

            if (balgassLeftMs > 0) {
              const isImminent = balgassLeftMs <= 60000;
              const nextLabel = isImminent ? 'BALGAS ZARAZ WCHODZI' : 'ODLICZANIE DO BALGASA';
              const nextTimer = formatCountdown(balgassLeftMs);
              const nextInnerHtml = `<span class="cw-balgass-label">${nextLabel}</span><span class="cw-balgass-timer">${nextTimer}</span>`;

              const rowClasses = ['cw-balgass-row', 'is-visible'];
              if (isImminent) rowClasses.push('is-imminent');

              const nextRowCls = rowClasses.join(' ');
              if (balgassRowEl.className !== nextRowCls) balgassRowEl.className = nextRowCls;
              if (balgassRowEl.innerHTML !== nextInnerHtml) balgassRowEl.innerHTML = nextInnerHtml;
            } else if (isSpawnBannerVisible) {
              const spawnLeftSec = 5 - elapsedSinceSpawnSec;
              const nextInnerHtml = `<span class="cw-balgass-label">BALGAS AKTYWNY</span><span class="cw-balgass-timer">${spawnLeftSec}s</span>`;
              const nextRowCls = 'cw-balgass-row is-visible is-spawned';

              if (balgassRowEl.className !== nextRowCls) balgassRowEl.className = nextRowCls;
              if (balgassRowEl.innerHTML !== nextInnerHtml) balgassRowEl.innerHTML = nextInnerHtml;
            } else {
              if (balgassRowEl.className !== 'cw-balgass-row') balgassRowEl.className = 'cw-balgass-row';
              if (balgassRowEl.innerHTML !== '') balgassRowEl.innerHTML = '';
            }
          } else {
            if (balgassRowEl.className !== 'cw-balgass-row') balgassRowEl.className = 'cw-balgass-row';
            if (balgassRowEl.innerHTML !== '') balgassRowEl.innerHTML = '';
          }
        }
      });
    }
  }

  window.openMajorEventTab = function(tabKey) {
    switchTab('eventsView');
    activateEventSubTab(tabKey);
  };

  function updateHomeQuickWidgets(now = new Date(), precomputedItems = null, precomputedMajor = null) {
    const gridContainer = document.getElementById('homeQuickGrid');
    const nowMs = now.getTime();
    const isLoggedIn = (auth && auth.currentUser) || localStorage.getItem("mu_logged_in") === "true";

    let items = precomputedItems;
    let majorStates = precomputedMajor;
    if (!items || !majorStates) {
      const built = buildUnifiedLiveEvents(now);
      items = built.items;
      majorStates = built.majorStates;
    }
    const top2Events = items.slice(0, 2);

    if (gridContainer) {
      let activeBosses = bossData.map(b => ({
        ...b,
        diff: new Date(b.targetTime).getTime() - nowMs
      })).filter(b => b.diff > -60000);
      activeBosses.sort((a, b) => a.diff - b.diff);
      const top2Bosses = activeBosses.slice(0, 2);

      const runningTimers = customTimers
        .filter(t => t.isRunning && t.remainingSeconds > 0)
        .sort((a, b) => a.remainingSeconds - b.remainingSeconds);
      const top2Timers = runningTimers.slice(0, 2);

      const quickSig = [
        isLoggedIn ? '1' : '0',
        top2Events.map(e => e.alertUniqueKey).join(','),
        top2Bosses.length > 0 ? top2Bosses.map(b => b.id).join(',') : 'empty_boss',
        top2Timers.map(t => t.id).join(',')
      ].join('|');

      const canPatchQuick = lastHomeQuickSig === quickSig;

      if (canPatchQuick) {
        top2Events.forEach((item, idx) => {
          const card = gridContainer.querySelector(`[data-quick-ev="${idx}"]`);
          if (!card) return;
          const isPulsing = item.isOpen || item.isRunning || item.isAlert5Min;
          let cardClass = "event-card home-live-event";
          if (isLoggedIn) cardClass += " home-live-clickable";
          if (isPulsing) cardClass += " open-now";
          if (card.className !== cardClass) card.className = cardClass;

          const timerSlot = card.querySelector('.live-timer-slot');
          if (timerSlot) {
            const nextTimerHtml = formatLiveCardTimerHtml(item);
            if (timerSlot.innerHTML !== nextTimerHtml) timerSlot.innerHTML = nextTimerHtml;
          }

          const timeVerb = item.customVerb || (item.isDaily ? 'Wejście' : (item.isRunning ? 'Koniec' : 'Start'));
          const rightTime = item.isRunning && !item.isDaily
            ? formatLocalHM(new Date(nowMs + item.diffMs))
            : item.localLabel;
          const localTimeEl = card.querySelector('.event-card-localtime');
          const nextLocalHtml = `${timeVerb}: <strong>${rightTime}</strong>`;
          if (localTimeEl && localTimeEl.innerHTML !== nextLocalHtml) localTimeEl.innerHTML = nextLocalHtml;
        });

        top2Bosses.forEach((boss, idx) => {
          const card = gridContainer.querySelector(`[data-quick-boss="${idx}"]`);
          if (!card) return;
          const totalSec = Math.floor(boss.diff / 1000);
          const hrs = Math.floor(totalSec / 3600);
          const m = Math.floor((totalSec % 3600) / 60);
          const s = Math.floor(totalSec % 60);

          let statusClass = "event-card home-live-boss";
          if (isLoggedIn) statusClass += " home-live-clickable";
          let timerDisplay = hrs > 0 ? `${hrs}h ${m}m ${s}s` : `${m}m ${String(s).padStart(2, '0')}s`;

          if (totalSec <= 120 && totalSec > 0) {
            statusClass += " open-now";
            timerDisplay = `${totalSec} sek!`;
          } else if (totalSec <= 0) {
            statusClass += " open-now";
            timerDisplay = "!!! READY !!!";
          }

          if (card.className !== statusClass) card.className = statusClass;
          const timerEl = card.querySelector('.event-card-timer');
          if (timerEl && timerEl.textContent !== timerDisplay) timerEl.textContent = timerDisplay;
        });

        top2Timers.forEach((timer, idx) => {
          const card = gridContainer.querySelector(`[data-quick-timer="${idx}"]`);
          if (!card) return;
          const hrs = Math.floor(timer.remainingSeconds / 3600);
          const m = String(Math.floor((timer.remainingSeconds % 3600) / 60)).padStart(2, '0');
          const s = String(timer.remainingSeconds % 60).padStart(2, '0');
          const timeStr = hrs > 0 ? `${hrs}h ${m}m ${s}s` : `${m}m ${s}s`;
          const timerEl = card.querySelector('.event-card-timer');
          if (timerEl && timerEl.textContent !== timeStr) timerEl.textContent = timeStr;
        });
      } else {
        lastHomeQuickSig = quickSig;
        let htmlContent = '';

        if (top2Events.length > 0) {
          htmlContent += `<div class="home-live-section-label"><span>Nadchodzące Eventy (Local Time)</span></div>`;
        }

        top2Events.forEach((item, idx) => {
          const isPulsing = item.isOpen || item.isRunning || item.isAlert5Min;
          let cardClass = "event-card home-live-event";
          if (isLoggedIn) cardClass += " home-live-clickable";
          if (isPulsing) cardClass += " open-now";

          const clickAttr = isLoggedIn ? `onclick="openMajorEventTab('${item.typeKey}')"` : '';
          const timeVerb = item.customVerb || (item.isDaily ? 'Wejście' : (item.isRunning ? 'Koniec' : 'Start'));
          const rightTime = item.isRunning && !item.isDaily
            ? formatLocalHM(new Date(nowMs + item.diffMs))
            : item.localLabel;

          htmlContent += `
            <div class="${cardClass}" data-quick-ev="${idx}" ${clickAttr}>
              <div class="event-card-name">
                <span class="home-live-name-row">
                  <span class="home-live-icon">${item.icon || '📅'}</span>
                  <span>${item.name}</span>
                </span>
              </div>
              <div class="live-timer-slot">${formatLiveCardTimerHtml(item)}</div>
              <div class="event-card-localtime">${timeVerb}: <strong>${rightTime}</strong></div>
            </div>
          `;
        });

        htmlContent += `<div class="home-live-section-label"><span>Nadchodzące Bossy</span></div>`;

        if (top2Bosses.length > 0) {
          top2Bosses.forEach((boss, idx) => {
            const totalSec = Math.floor(boss.diff / 1000);
            const hrs = Math.floor(totalSec / 3600);
            const m = Math.floor((totalSec % 3600) / 60);
            const s = Math.floor(totalSec % 60);

            let statusClass = "event-card home-live-boss";
            if (isLoggedIn) statusClass += " home-live-clickable";
            let timerDisplay = hrs > 0 ? `${hrs}h ${m}m ${s}s` : `${m}m ${String(s).padStart(2, '0')}s`;

            if (totalSec <= 120 && totalSec > 0) {
              statusClass += " open-now";
              timerDisplay = `${totalSec} sek!`;
            } else if (totalSec <= 0) {
              statusClass += " open-now";
              timerDisplay = "!!! READY !!!";
            }

            const clickAttr = isLoggedIn ? `onclick="switchTab('bossView')"` : '';

            htmlContent += `
              <div class="${statusClass}" data-quick-boss="${idx}" ${clickAttr}>
                <div class="event-card-name">
                  <span class="home-live-boss-row">
                    <span class="home-live-icon">💀</span>
                    <span class="home-live-boss-stack">
                      <span class="home-live-boss-name">${escapeHTML(boss.boss)}</span>
                      ${renderChannelBadge(boss.ch)}
                    </span>
                  </span>
                </div>
                <div class="event-card-timer">${timerDisplay}</div>
                <div class="event-card-localtime">Resp: <strong>${formatHM(new Date(boss.targetTime))}</strong></div>
              </div>
            `;
          });
        } else {
          htmlContent += `
            <div class="event-card home-live-boss home-live-empty ${isLoggedIn ? 'home-live-clickable' : ''}" ${isLoggedIn ? "onclick=\"switchTab('bossView')\"" : ""}>
              <div>
                ${isLoggedIn ? "🔓" : "🔒"} Brak aktywnych respów. <span class="home-live-empty-cta">${isLoggedIn ? "Dodaj respawn &rarr;" : "Zaloguj się powyżej"}</span>
              </div>
            </div>
          `;
        }

        if (top2Timers.length > 0) {
          htmlContent += `<div class="home-live-section-label"><span>Moje Aktywne Timery</span></div>`;
          top2Timers.forEach((timer, idx) => {
            const hrs = Math.floor(timer.remainingSeconds / 3600);
            const m = String(Math.floor((timer.remainingSeconds % 3600) / 60)).padStart(2, '0');
            const s = String(timer.remainingSeconds % 60).padStart(2, '0');
            const timeStr = hrs > 0 ? `${hrs}h ${m}m ${s}s` : `${m}m ${s}s`;

            htmlContent += `
              <div class="event-card home-live-timer home-live-clickable" data-quick-timer="${idx}" onclick="switchTab('timerView')">
                <div class="event-card-name">
                  <span class="home-live-name-row">
                    <span class="home-live-icon">⏱️</span>
                    <span>${escapeHTML(timer.label)}</span>
                  </span>
                </div>
                <div class="event-card-timer" style="color: #00e69d;">${timeStr}</div>
                <div class="event-card-localtime">Timer: <strong>Aktywny</strong></div>
              </div>
            `;
          });
        }

        gridContainer.innerHTML = htmlContent;
      }

      const timerBadge = document.getElementById('homeTimerBadge');
      if (timerBadge) {
        if (runningTimers.length > 0) {
          timerBadge.textContent = `AKTYWNE: ${runningTimers.length}`;
          timerBadge.classList.add('badge-active');
        } else {
          timerBadge.textContent = 'AUTOZAPIS';
          timerBadge.classList.remove('badge-active');
        }
      }

      const bossBadge = document.getElementById('homeBossBadge');
      if (bossBadge) {
        if (!isLoggedIn) {
          bossBadge.textContent = '🔒 LOGOWANIE';
          bossBadge.classList.remove('badge-active');
        } else if (activeBosses.length > 0) {
          bossBadge.textContent = `AKTYWNE: ${activeBosses.length}`;
          bossBadge.classList.add('badge-active');
        } else {
          bossBadge.textContent = 'RESPAWNY';
          bossBadge.classList.remove('badge-active');
        }
      }

      const eventsBadge = document.getElementById('homeEventsBadge');
      if (eventsBadge) {
        eventsBadge.textContent = isLoggedIn ? 'UTC → LOKALNY' : '🔒 LOGOWANIE';
      }
    }

    updateHomeWorldWidgets(now, majorStates);
  }

  function tickWorldAndEvents(forceAll = false) {
    const now = new Date();
    const { items, majorStates } = buildUnifiedLiveEvents(now);

    process5MinEventAlerts(items, majorStates);

    const homeViewEl = document.getElementById('homeView');
    const eventsViewEl = document.getElementById('eventsView');

    if (forceAll || (homeViewEl && !homeViewEl.classList.contains('hidden'))) {
      updateHomeQuickWidgets(now, items, majorStates);
    }
    if (forceAll || (eventsViewEl && !eventsViewEl.classList.contains('hidden'))) {
      updateEventsSystem(now, items);
    }
  }

  window.refreshWorldAndEvents = tickWorldAndEvents;
  setInterval(() => tickWorldAndEvents(false), 1000);
  tickWorldAndEvents(true);

  // ==========================================
  // 9. GOOGLE AUTHENTICATION (FIREBASE)
  // ==========================================
  function updateLoginButtonState() {
    const loginBtnContainer = document.getElementById("google-login-button");
    if (!loginBtnContainer) return;

    const termsCheckbox = document.getElementById("acceptTerms");
    const marketingCheckbox = document.getElementById("acceptMarketing");

    const isSavedAgreement = localStorage.getItem("mu_terms_accepted") === "true";
    if (termsCheckbox) {
      termsCheckbox.checked = isSavedAgreement;
    }
    if (marketingCheckbox) {
      marketingCheckbox.checked = localStorage.getItem("mu_marketing_accepted") === "true";
    }

    const isAgreed = (termsCheckbox && termsCheckbox.checked) || isSavedAgreement;

    loginBtnContainer.style.display = "block";
    loginBtnContainer.innerHTML = `
      <button id="customLoginBtn" style="width: 100%; padding: 12px 16px; background: ${isAgreed ? '#ffffff' : '#f1f3f4'}; color: ${isAgreed ? '#3c4043' : '#9aa0a6'}; border: 1px solid #dadce0; border-radius: 6px; font-weight: 500; cursor: ${isAgreed ? 'pointer' : 'not-allowed'}; display: flex; align-items: center; justify-content: center; gap: 12px; font-size: 0.95rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); opacity: ${isAgreed ? '1' : '0.5'};">
        <svg width="18" height="18" viewBox="0 0 48 48" style="opacity: ${isAgreed ? '1' : '0.5'};">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.7 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        </svg>
        <span>Zaloguj się przez Google</span>
      </button>
    `;

    const btn = document.getElementById("customLoginBtn");
    if (btn) {
      if (isAgreed) {
        btn.onclick = () => {
          signInWithPopup(auth, provider).catch((error) => {
            console.error("Błąd logowania Firebase:", error);
          });
        };
      } else {
        btn.onclick = (e) => {
          e.preventDefault();
          alert("Musisz najpierw zaakceptować Regulamin, aby się zalogować.");
        };
      }
    }
  }

  onAuthStateChanged(auth, async (user) => {
    const profileContainer = document.getElementById("user-profile-info");
    const loginBtnContainer = document.getElementById("google-login-button");
    const displayNameSpan = document.getElementById("user-display-name");
    const consentContainer = document.getElementById("consentContainer");

    if (user) {
      localStorage.setItem("mu_logged_in", "true");
      localStorage.setItem("mu_user_email", user.email);
      localStorage.setItem("mu_user_name", user.displayName || user.email);

      try {
        const userRef = doc(db, "users", user.uid);
        const termsAccepted = localStorage.getItem("mu_terms_accepted") === "true";
        const marketingAccepted = localStorage.getItem("mu_marketing_accepted") === "true";

        await setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || "",
          termsAccepted: termsAccepted,
          marketingAccepted: marketingAccepted,
          lastLogin: serverTimestamp()
        }, { merge: true });
      } catch (error) {
        console.error("Błąd zapisu użytkownika w bazie Firestore:", error);
      }

      if (loginBtnContainer) loginBtnContainer.style.display = "none";
      if (consentContainer) consentContainer.style.display = "none";
      if (profileContainer) {
        profileContainer.style.display = "flex";
        if (displayNameSpan) displayNameSpan.textContent = `Witaj, ${user.displayName || user.email}!`;
      }
      setAccessRestrictions(true);
      if (typeof window.refreshFaqAdminState === 'function') window.refreshFaqAdminState(user);
      if (typeof window.refreshMaintAdminState === 'function') window.refreshMaintAdminState(user);
    } else {
      localStorage.removeItem("mu_logged_in");
      localStorage.removeItem("mu_user_email");
      localStorage.removeItem("mu_user_name");

      if (profileContainer) profileContainer.style.display = "none";

      const isSavedAgreement = localStorage.getItem("mu_terms_accepted") === "true";
      if (consentContainer) {
        consentContainer.style.display = isSavedAgreement ? "none" : "block";
      }

      updateLoginButtonState();
      setAccessRestrictions(false);
      if (typeof window.refreshFaqAdminState === 'function') window.refreshFaqAdminState(null);
      if (typeof window.refreshMaintAdminState === 'function') window.refreshMaintAdminState(null);
    }
  });

  const acceptTermsEl = document.getElementById("acceptTerms");
  const acceptMarketingEl = document.getElementById("acceptMarketing");

  acceptTermsEl?.addEventListener('change', (e) => {
    if (e.target.checked) {
      localStorage.setItem("mu_terms_accepted", "true");
    } else {
      localStorage.removeItem("mu_terms_accepted");
    }
    if (!auth.currentUser) {
      updateLoginButtonState();
    }
  });

  acceptMarketingEl?.addEventListener('change', (e) => {
    if (e.target.checked) {
      localStorage.setItem("mu_marketing_accepted", "true");
    } else {
      localStorage.removeItem("mu_marketing_accepted");
    }
  });

  document.getElementById("logout-btn")?.addEventListener('click', () => {
    signOut(auth).catch((error) => {
      console.error("Błąd wylogowania:", error);
    });
  });

  function setAccessRestrictions(fullAccess) {
    const bossBtn = document.getElementById("tabBossBtn");
    const eventsBtn = document.getElementById("tabEventsBtn");

    [bossBtn, eventsBtn].forEach(btn => {
      if (btn) {
        btn.style.opacity = fullAccess ? "1" : "0.3";
        btn.style.pointerEvents = fullAccess ? "auto" : "none";
      }
    });

    const homeBossCard = document.getElementById("homeBossCard");
    const homeEventsCard = document.getElementById("homeEventsCard");

    [homeBossCard, homeEventsCard].forEach(card => {
      if (card) {
        card.style.opacity = fullAccess ? "1" : "0.3";
        card.style.pointerEvents = fullAccess ? "auto" : "none";
        card.style.filter = fullAccess ? "none" : "grayscale(80%)";
        card.style.cursor = fullAccess ? "pointer" : "not-allowed";
      }
    });
  }

  // ==========================================
  // 10. KSIĘGA ZAPYTAŃ (FAQ / FIRESTORE)
  // ==========================================
  let faqEntries = [];
  let faqLoadError = null;

  const faqAdminPanel = document.getElementById('faqAdminPanel');
  const faqToggleFormBtn = document.getElementById('faqToggleFormBtn');
  const faqAdminForm = document.getElementById('faqAdminForm');
  const faqEditIdInput = document.getElementById('faqEditId');
  const faqQuestionInput = document.getElementById('faqQuestionInput');
  const faqAnswerInput = document.getElementById('faqAnswerInput');
  const faqSubmitBtn = document.getElementById('faqSubmitBtn');
  const faqCancelEditBtn = document.getElementById('faqCancelEditBtn');
  const faqSearchInput = document.getElementById('faqSearchInput');
  const faqCountBadge = document.getElementById('faqCountBadge');
  const faqListContainer = document.getElementById('faqListContainer');

  function resetFaqForm(closeForm = false) {
    if (faqEditIdInput) faqEditIdInput.value = '';
    if (faqQuestionInput) faqQuestionInput.value = '';
    if (faqAnswerInput) faqAnswerInput.value = '';
    if (faqSubmitBtn) faqSubmitBtn.textContent = 'Dodaj do Księgi';
    if (faqCancelEditBtn) faqCancelEditBtn.classList.add('hidden');
    if (closeForm && faqAdminForm) {
      faqAdminForm.classList.add('hidden');
      if (faqToggleFormBtn) faqToggleFormBtn.textContent = '+ Dodaj wpis';
    }
  }

  function refreshFaqAdminState(user) {
    const admin = isFaqAdmin(user);
    if (faqAdminPanel) {
      faqAdminPanel.classList.toggle('hidden', !admin);
    }
    if (!admin) {
      resetFaqForm(true);
    }
    renderFaqList();
  }

  window.refreshFaqAdminState = refreshFaqAdminState;

  function renderFaqList() {
    if (!faqListContainer) return;

    const searchTerm = (faqSearchInput?.value || '').trim().toLowerCase();
    const admin = isFaqAdmin();

    const homeFaqBadge = document.getElementById('homeFaqBadge');
    if (homeFaqBadge) {
      if (faqEntries.length > 0) {
        homeFaqBadge.textContent = `WPISY: ${faqEntries.length}`;
        homeFaqBadge.classList.add('badge-active');
      } else {
        homeFaqBadge.textContent = 'FAQ • Q&A';
        homeFaqBadge.classList.remove('badge-active');
      }
    }

    if (faqLoadError) {
      if (faqCountBadge) faqCountBadge.textContent = 'Wpisy: 0';
      const isPerm = faqLoadError === 'permission-denied';
      faqListContainer.innerHTML = `
        <div class="faq-state-box faq-state-error">
          <strong>${isPerm ? 'Brak uprawnień odczytu kolekcji "faq" w Firestore.' : 'Nie udało się pobrać wpisów Księgi Zapytań.'}</strong>
          <p>${isPerm ? 'Ustaw reguły dostępu w panelu Firebase Firestore dla kolekcji <code>faq</code>, aby wpisy mogły się ładować.' : 'Sprawdź połączenie z internetem i odśwież stronę.'}</p>
        </div>
      `;
      return;
    }

    const filtered = faqEntries.filter(item => {
      if (!searchTerm) return true;
      const q = (item.question || '').toLowerCase();
      const a = (item.answer || '').toLowerCase();
      return q.includes(searchTerm) || a.includes(searchTerm);
    });

    if (faqCountBadge) {
      faqCountBadge.textContent = searchTerm
        ? `Wyniki: ${filtered.length} / ${faqEntries.length}`
        : `Wpisy: ${faqEntries.length}`;
    }

    if (faqEntries.length === 0) {
      faqListContainer.innerHTML = `
        <div class="faq-state-box">
          📖 Księga Zapytań jest jeszcze pusta.${admin ? ' Kliknij <strong>„+ Dodaj wpis”</strong> powyżej, aby dodać pierwsze pytanie i odpowiedź.' : ''}
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      faqListContainer.innerHTML = `
        <div class="faq-state-box">
          Nie znaleziono wpisów pasujących do hasła „${escapeHTML(faqSearchInput?.value || '')}”.
        </div>
      `;
      return;
    }

    let html = '';
    filtered.forEach((item, idx) => {
      const adminActions = admin
        ? `
          <div class="faq-item-actions">
            <button type="button" class="faq-action-btn faq-edit-btn" data-action="edit" data-id="${escapeHTML(item.id)}">Edytuj</button>
            <button type="button" class="faq-action-btn faq-delete-btn" data-action="delete" data-id="${escapeHTML(item.id)}">Usuń</button>
          </div>
        `
        : '';

      html += `
        <article class="faq-item-card" data-id="${escapeHTML(item.id)}">
          <div class="faq-item-top">
            <span class="faq-q-badge">PYTANIE #${idx + 1}</span>
            ${adminActions}
          </div>
          <h3 class="faq-q-text">${escapeHTML(item.question)}</h3>
          <div class="faq-a-box">${escapeHTML(item.answer)}</div>
        </article>
      `;
    });

    faqListContainer.innerHTML = html;
  }

  faqToggleFormBtn?.addEventListener('click', () => {
    if (!faqAdminForm) return;
    const willOpen = faqAdminForm.classList.contains('hidden');
    if (willOpen) {
      faqAdminForm.classList.remove('hidden');
      faqToggleFormBtn.textContent = '− Zwiń formularz';
      faqQuestionInput?.focus();
    } else {
      resetFaqForm(true);
    }
  });

  faqCancelEditBtn?.addEventListener('click', () => {
    resetFaqForm(true);
  });

  faqSearchInput?.addEventListener('input', () => {
    renderFaqList();
  });

  faqAdminForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isFaqAdmin()) {
      alert('Brak uprawnień administratora do zapisu wpisów.');
      return;
    }

    const question = (faqQuestionInput?.value || '').trim();
    const answer = (faqAnswerInput?.value || '').trim();
    const editId = (faqEditIdInput?.value || '').trim();

    if (!question || !answer) {
      alert('Wpisz zarówno pytanie, jak i odpowiedź.');
      return;
    }

    const prevText = faqSubmitBtn ? faqSubmitBtn.textContent : '';
    if (faqSubmitBtn) {
      faqSubmitBtn.disabled = true;
      faqSubmitBtn.textContent = 'Zapisywanie...';
    }

    try {
      if (editId) {
        await updateDoc(doc(db, 'faq', editId), {
          question,
          answer,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'faq'), {
          question,
          answer,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          authorEmail: auth.currentUser?.email || ''
        });
      }
      playSound('click');
      resetFaqForm(true);
    } catch (err) {
      console.error('Błąd zapisu wpisu w Księdze Zapytań:', err);
      alert('Nie udało się zapisać wpisu w Firestore. Sprawdź reguły dostępu w Firebase Console.');
    } finally {
      if (faqSubmitBtn) {
        faqSubmitBtn.disabled = false;
        faqSubmitBtn.textContent = prevText || 'Dodaj do Księgi';
      }
    }
  });

  faqListContainer?.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || !isFaqAdmin()) return;

    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');
    const entry = faqEntries.find(item => item.id === id);
    if (!entry) return;

    if (action === 'edit') {
      if (faqAdminForm) faqAdminForm.classList.remove('hidden');
      if (faqToggleFormBtn) faqToggleFormBtn.textContent = '− Zwiń formularz';
      if (faqEditIdInput) faqEditIdInput.value = entry.id;
      if (faqQuestionInput) faqQuestionInput.value = entry.question || '';
      if (faqAnswerInput) faqAnswerInput.value = entry.answer || '';
      if (faqSubmitBtn) faqSubmitBtn.textContent = 'Zapisz zmiany';
      if (faqCancelEditBtn) faqCancelEditBtn.classList.remove('hidden');
      faqAdminPanel?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      faqQuestionInput?.focus();
    } else if (action === 'delete') {
      if (!confirm(`Usunąć pytanie: "${entry.question}"?`)) return;
      try {
        await deleteDoc(doc(db, 'faq', entry.id));
        if (faqEditIdInput?.value === entry.id) {
          resetFaqForm(true);
        }
      } catch (err) {
        console.error('Błąd usuwania wpisu FAQ:', err);
        alert('Nie udało się usunąć wpisu z Firestore.');
      }
    }
  });

  try {
    const faqQuery = query(collection(db, 'faq'), orderBy('createdAt', 'asc'));
    onSnapshot(faqQuery, (snapshot) => {
      faqLoadError = null;
      faqEntries = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      renderFaqList();
    }, (error) => {
      console.error('Błąd subskrypcji Księgi Zapytań:', error);
      faqLoadError = error?.code || 'unknown';
      renderFaqList();
    });
  } catch (err) {
    console.error('Błąd inicjalizacji Księgi Zapytań:', err);
    faqLoadError = err?.code || 'unknown';
    renderFaqList();
  }

  refreshFaqAdminState(auth.currentUser);
  refreshMaintAdminState(auth.currentUser);

  // ==========================================
  // 11. SB CALC (SOUL BARRIER CALCULATOR)
  // ==========================================
  const sbStrengthenerTable = [
    0,     // 0
    1.81,  // 1
    3.03,  // 2
    4.16,  // 3
    5.22,  // 4
    6.20,  // 5
    7.10,  // 6
    7.93,  // 7
    8.69,  // 8
    9.39,  // 9
    10.02, // 10
    10.59, // 11
    11.10, // 12
    11.56, // 13
    11.97, // 14
    12.33, // 15
    12.65, // 16
    12.92, // 17
    13.16, // 18
    13.36, // 19
    13.52  // 20
  ];

  const sbSkillLevelEl = document.getElementById('sbSkillLevel');
  if (sbSkillLevelEl) {
    sbSkillLevelEl.innerHTML = sbStrengthenerTable
      .map((bonus, lvl) => {
        const bonusStr = bonus === 0 ? '0%' : `+${bonus.toFixed(2)}%`;
        return `<option value="${lvl}">${lvl} / 20 (${bonusStr})</option>`;
      })
      .join('');
  }

  function formatSbRawPercent(val) {
    return val.toFixed(2) + '%';
  }

  function calculateSoulBarrier() {
    const baseAgiEl = document.getElementById('sbBaseAgi');
    const bonusAgiEl = document.getElementById('sbBonusAgi');
    const baseEneEl = document.getElementById('sbBaseEne');
    const bonusEneEl = document.getElementById('sbBonusEne');
    const targetEl = document.getElementById('sbTargetPercent');
    const wingEl = document.getElementById('sbWingAbsorb');
    const splitSliderEl = document.getElementById('sbSplitSlider');

    if (!baseAgiEl || !sbSkillLevelEl) return;

    const baseAgi = Math.max(0, Math.floor(parseFloat(baseAgiEl.value) || 0));
    const bonusAgi = Math.max(0, Math.floor(parseFloat(bonusAgiEl?.value) || 0));
    const baseEne = Math.max(0, Math.floor(parseFloat(baseEneEl?.value) || 0));
    const bonusEne = Math.max(0, Math.floor(parseFloat(bonusEneEl?.value) || 0));

    const totalAgi = baseAgi + bonusAgi;
    const totalEne = baseEne + bonusEne;

    const skillLevel = Math.min(20, Math.max(0, parseInt(sbSkillLevelEl.value, 10) || 0));
    const skillBonus = sbStrengthenerTable[skillLevel] || 0;

    const rawTargetStr = targetEl ? targetEl.value.trim() : '';
    const parsedTarget = rawTargetStr === '' ? 90 : parseFloat(rawTargetStr);
    const rawTarget = isNaN(parsedTarget) ? 90 : parsedTarget;
    const clampedTarget = Math.min(90, Math.max(0, Math.floor(rawTarget)));

    const capWarningEl = document.getElementById('sbTargetCapWarning');
    if (capWarningEl) {
      capWarningEl.classList.toggle('hidden', rawTarget <= 90);
    }

    const wingRaw = parseFloat(wingEl?.value);
    const wingAbsorbPercent = (!isNaN(wingRaw) && wingRaw > 0) ? Math.min(100, wingRaw) : 0;

    const agiBonus = Math.floor(totalAgi / 50);
    const eneBonus = Math.floor(totalEne / 200);
    const rawSbPercent = 10 + agiBonus + eneBonus + skillBonus;
    const effectiveSbPercent = Math.min(90, Math.floor(rawSbPercent));

    const missingSbPercent = Math.max(0, clampedTarget - effectiveSbPercent);
    const agiShare = splitSliderEl ? Math.min(100, Math.max(0, parseInt(splitSliderEl.value, 10) || 0)) : 100;
    const eneShare = 100 - agiShare;

    let neededAgi = 0;
    let neededEne = 0;
    let splitAgi = 0;
    let splitEne = 0;

    if (missingSbPercent > 0) {
      const neededWholePoints = Math.max(1, Math.ceil(clampedTarget - rawSbPercent - 1e-9));
      const agiToNextStep = 50 - (totalAgi % 50);
      const eneToNextStep = 200 - (totalEne % 200);

      neededAgi = agiToNextStep + Math.max(0, neededWholePoints - 1) * 50;
      neededEne = eneToNextStep + Math.max(0, neededWholePoints - 1) * 200;

      const agiSteps = Math.round(neededWholePoints * (agiShare / 100));
      const eneSteps = neededWholePoints - agiSteps;
      splitAgi = agiSteps > 0 ? agiToNextStep + (agiSteps - 1) * 50 : 0;
      splitEne = eneSteps > 0 ? eneToNextStep + (eneSteps - 1) * 200 : 0;
    }

    const totalAgiDisplay = document.getElementById('sbTotalAgiDisplay');
    const totalEneDisplay = document.getElementById('sbTotalEneDisplay');
    const skillBonusPill = document.getElementById('sbSkillBonusPill');
    if (totalAgiDisplay) totalAgiDisplay.textContent = totalAgi.toLocaleString('pl-PL');
    if (totalEneDisplay) totalEneDisplay.textContent = totalEne.toLocaleString('pl-PL');
    if (skillBonusPill) skillBonusPill.textContent = skillBonus === 0 ? '0%' : `+${skillBonus.toFixed(2)}%`;

    const effectiveDisplay = document.getElementById('sbEffectiveDisplay');
    const capStatusBadge = document.getElementById('sbCapStatusBadge');
    const rawDisplay = document.getElementById('sbRawDisplay');

    if (effectiveDisplay) effectiveDisplay.textContent = `${effectiveSbPercent}%`;
    if (capStatusBadge) {
      const isCapped = effectiveSbPercent >= 90;
      capStatusBadge.textContent = isCapped ? 'OSIĄGNIĘTO CAP 90%' : 'PONIŻEJ CAPU 90%';
      capStatusBadge.classList.toggle('sb-status-capped', isCapped);
      capStatusBadge.classList.toggle('sb-status-below', !isCapped);
    }
    if (rawDisplay) {
      rawDisplay.textContent = rawSbPercent > 90
        ? `${formatSbRawPercent(rawSbPercent)} (cap 90%)`
        : formatSbRawPercent(rawSbPercent);
    }

    const wingsDisplay = document.getElementById('sbTotalWithWingsDisplay');
    const wingsMeta = document.getElementById('sbTotalWithWingsMeta');
    if (wingsDisplay && wingsMeta) {
      if (wingAbsorbPercent > 0) {
        const sbFrac = effectiveSbPercent / 100;
        const wingFrac = wingAbsorbPercent / 100;
        const totalAbsorbDecimal = 1 - (1 - sbFrac) * (1 - wingFrac);
        const totalAbsorbPercent = Math.floor((totalAbsorbDecimal + 1e-12) * 100);

        wingsDisplay.textContent = `${totalAbsorbPercent}%`;
        wingsDisplay.classList.remove('sb-wings-inactive');
        wingsMeta.textContent = `SB ${effectiveSbPercent}% + Wingi ${Number(wingAbsorbPercent.toFixed(2))}% (${totalAbsorbDecimal.toFixed(4)} → ${totalAbsorbPercent}%)`;
      } else {
        wingsDisplay.textContent = 'Bez wingów';
        wingsDisplay.classList.add('sb-wings-inactive');
        wingsMeta.textContent = `Liczono bez absorpcji skrzydeł — sam SB: ${effectiveSbPercent}%`;
      }
    }

    const targetLabel = document.getElementById('sbTargetLabel');
    const missingDisplay = document.getElementById('sbMissingPercentDisplay');
    const neededAgiDisplay = document.getElementById('sbNeededAgiDisplay');
    const neededEneDisplay = document.getElementById('sbNeededEneDisplay');

    if (targetLabel) targetLabel.textContent = `${clampedTarget}%`;
    if (missingDisplay) {
      missingDisplay.textContent = missingSbPercent > 0
        ? `${missingSbPercent}%`
        : '0% (Target osiągnięty!)';
    }
    if (neededAgiDisplay) {
      neededAgiDisplay.textContent = missingSbPercent > 0
        ? `+${neededAgi.toLocaleString('pl-PL')} AGI`
        : '0 AGI';
    }
    if (neededEneDisplay) {
      neededEneDisplay.textContent = missingSbPercent > 0
        ? `+${neededEne.toLocaleString('pl-PL')} ENE`
        : '0 ENE';
    }

    const splitRatioLabel = document.getElementById('sbSplitRatioLabel');
    const splitResultBox = document.getElementById('sbSplitResultBox');
    if (splitRatioLabel) splitRatioLabel.textContent = `${agiShare}% AGI / ${eneShare}% ENE`;
    if (splitResultBox) {
      if (missingSbPercent <= 0) {
        splitResultBox.classList.add('sb-split-done');
        splitResultBox.innerHTML = `Target <strong>${clampedTarget}%</strong> osiągnięty — potrzebujesz <strong>0 pkt</strong>!`;
      } else {
        splitResultBox.classList.remove('sb-split-done');
        splitResultBox.innerHTML = `Potrzebujesz: <strong>+${splitAgi.toLocaleString('pl-PL')} AGI</strong> oraz <strong>+${splitEne.toLocaleString('pl-PL')} ENE</strong>`;
      }
    }

    document.querySelectorAll('#sbView .sb-mode-btn').forEach(btn => {
      const btnShare = parseInt(btn.getAttribute('data-agi-share'), 10);
      btn.classList.toggle('active', btnShare === agiShare);
    });
  }

  const sbViewEl = document.getElementById('sbView');
  if (sbViewEl) {
    sbViewEl.addEventListener('input', calculateSoulBarrier);
    sbViewEl.addEventListener('change', calculateSoulBarrier);

    sbViewEl.querySelectorAll('.sb-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const share = btn.getAttribute('data-agi-share');
        const slider = document.getElementById('sbSplitSlider');
        if (slider && share !== null) {
          slider.value = share;
          calculateSoulBarrier();
        }
      });
    });
  }

  calculateSoulBarrier();
  updateSpeedGaps();
});