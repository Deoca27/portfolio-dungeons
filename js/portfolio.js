'use strict';

/* =====================================================================
   DATA PORTOFOLIO & TAUTAN EKSTERNAL
   Edit file ini kapan saja untuk memperbarui profil, proyek, atau link.
   ===================================================================== */

const EXTERNAL_LINKS = {
  youtube: {
    label: `▶ YouTube`,
    url: 'https://www.youtube.com/@KuradeaDCA'
  },
  website: {
    label: '🌐 Web Portofolio',
    url: 'https://deoca27.github.io/portofolio/'
  }
};

const PORTFOLIO = {
  name: 'Deo Cahyo Anggoro',
  role: 'Full Stack Developer • Conten Creator',
  about: {
    text: [
      'Halo! Saya Deo Cahyo Anggoro, lulusan Informatika (Cumlaude) yang senang membangun pengalaman web interaktif.',
      'Saya percaya portofolio tidak harus membosankan. Itulah sebabnya kamu sedang membacanya di dalam sebuah dungeon! 😄'
    ],
    facts: [
      ['📍 Lokasi', 'Indonesia'],
      ['🎓 Pendidikan', 'S1 Informatika (Cumlaude)'],
      ['💼 Peran', 'Full Stack Developer'],
      ['🎮 Minat', 'Web Dev, IoT/ESP32, Game Dev, Conten Creator']
    ]
  },
  experience: [
    {
      role: 'Full Stack Developer',
      company: 'PT Enigma Cipta Humanika',
      period: 'November, 2026 — Present',
      desc: '- Participated in the MagangHub internship program.'
    },
    {
      role: 'Internship',
      company: 'PT Enigma Cipta Humanika',
      period: 'Juli, 2025 - September, 2025',
      desc: '- Completed a university-required internship at Enigma Camp. <br> - Completed assigned tasks under the guidance of a mentor.'
    },
    {
      role: 'MEETING FOCUS (Jakarta Eye Center) | Software Quality Assurance',
      company: 'Jakarta Eye Center',
      period: 'November, 2025 - December, 2025',
      desc: `- Performed manual functional and UI testing to verify application features. 
            <br> - Documented testing results and identified issues using Microsoft Excel.
            <br> - Used Chrome Developer Tools (Inspect) to inspect UI elements during testing.`
    },
    {
      role: 'JEC WEBSITE REVAMP (Jakarta Eye Center) | Software Quality Assurance',
      company: 'Jakarta Eye Center',
      period: 'January, 2025 - March, 2025"',
      desc:  `- Conducted manual testing to validate website functionality and user interface. 
            <br> - Verified feature implementation against project requirements.
            <br> - Recorded testing findings in Microsoft Excel and communicated issues to the development team.`
    }

  ],
  projects: [
    {
      name: 'Portfolio Dungeons',
      tech: 'HTML • WebGL • JavaScript',
      desc: 'Portofolio interaktif bergaya action-RPG isometrik — yang sedang kamu mainkan sekarang.',
      link: '#'
    },
    {
      name: 'Other Projects',
      tech: '',
      desc: 'a collection of my projects',
      link: 'https://deoca27.github.io/portofolio/#projects'
    },
  ],
  achievements: [
    {
      title: 'Lulusan Cumlaude S1 Informatika',
      year: '2026',
      desc: 'Universitas Teknokrat Indonesia dengan IPK 3.75.'
    },
    {
      title: 'INDONESIA ROBOT CONTEST (Humanoid Robot Soccer Division)',
      year: '2023',
      desc: `Served as a member of the Humanoid Soccer Robot Team at Universitas Teknokrat Indonesia.
            <br>Achieved 4th Place in the Regional Indonesian Robot Contest (KRI).
            <br>Qualified for the National Indonesian Robot Contest (KRI).`
    },
    {
      title: '1st Place – AR/VR Competition',
      year: '2024',
      desc: 'Teknokrat Academic Expo — January 2024'
    },
    {
      title: '1st Place – Mobile Programming Competition',
      year: '2024',
      desc: 'Teknokrat Academic Expo — June 2024'
    },
    {
      title: '1st Place – Machine Learning Competition',
      year: '2025',
      desc: 'Teknokrat Academic Expo — June 2025'
    },
    {
      title: 'GEMASTIK (Game Development Division)',
      year: '2025',
      desc:  `Created and designed 2D and 3D game assets.
            <br>Collaborated with the development team to support game production.`
    }
  ],
  skills: [
    { name: 'HTML, CSS & Tailwind', level: 92 },
    { name: 'JavaScript & TypeScript', level: 88 },
    { name: 'Next.js & React', level: 85 },
    { name: 'Video editing, thumbnail, and content creation', level: 80 },
    { name: 'Microsoft Office', level: 80 },
    { name: 'IoT & ESP32', level: 78 }
  ],
  contact: [
    { label: 'YouTube', value: 'Kuradea DCA', link: 'https://www.youtube.com/@KuradeaDCA' },,
    { label: 'Instagram', value: 'deo.ca_', link: 'https://www.instagram.com/deo.ca_' },
    { label: 'Portfolio Web', value: 'deoca27.github.io/portofolio', link: 'https://deoca27.github.io/portofolio/' },
    { label: 'GitHub', value: 'deoca27', link: 'https://github.com/deoca27' },
    { label: 'LinkedIn', value: 'Deo Cahyo Anggoro', link: 'https://www.linkedin.com/in/deo-cahyo-anggoro' },
    { label: 'Email', value: 'deocahyoanggoro@gmail.com', link: 'mailto:deocahyoanggoro@gmail.com' }
  ]
};

const SECTIONS = [
  { id: 'about', title: 'About Me', place: 'Perkemahan Sang Petualang', icon: '👤', col: [0.35, 0.95, 0.5] },
  { id: 'experience', title: 'My Experience', place: 'Reruntuhan Pengalaman', icon: '🏰', col: [0.45, 0.7, 1] },
  { id: 'projects', title: 'My Projects', place: 'Bengkel Kreasi', icon: '⚒️', col: [1, 0.6, 0.25] },
  { id: 'achievements', title: 'My Achievements', place: 'Kuil Kejayaan', icon: '🏆', col: [1, 0.86, 0.25] },
  { id: 'skills', title: 'My Skills', place: 'Perpustakaan Ilmu', icon: '📚', col: [0.75, 0.5, 1] },
  { id: 'contact', title: 'Contact', place: 'Gerbang Portal', icon: '✉️', col: [1, 0.42, 0.72] }
];

function sectionHTML(id) {
  const D = PORTFOLIO;
  if (id === 'about') {
    return `
      <div class="hero">
        <div class="ava">${D.name.charAt(0)}</div>
        <div><h3>${D.name}</h3><span>${D.role}</span></div>
      </div>
      ${D.about.text.map(t => `<p>${t}</p>`).join('')}
      <div class="facts">
        ${D.about.facts.map(f => `<div><small>${f[0]}</small>${f[1]}</div>`).join('')}
      </div>`;
  }
  if (id === 'experience') {
    return D.experience.map(e => `
      <div class="tl">
        <b>${e.role}</b>
        <span>${e.company} · ${e.period}</span>
        <p>${e.desc}</p>
      </div>`).join('');
  }
  if (id === 'projects') {
    return `<div class="grid">
      ${D.projects.map(p => `
        <div class="card">
          <b>${p.name}</b>
          <small>${p.tech}</small>
          <p>${p.desc}</p>
          ${p.link && p.link !== '#' ? `<a href="${p.link}" target="_blank" rel="noopener">Lihat Proyek →</a>` : ''}
        </div>`).join('')}
    </div>`;
  }
  if (id === 'achievements') {
    return D.achievements.map(a => `
      <div class="ach">
        <i>🏆</i>
        <div><b>${a.title}</b> <small>${a.year}</small><p>${a.desc}</p></div>
      </div>`).join('');
  }
  if (id === 'skills') {
    return D.skills.map(s => `
      <div class="sk">
        <div><b>${s.name}</b><span>${s.level}%</span></div>
        <u><i style="width:${s.level}%"></i></u>
      </div>`).join('');
  }
  return `
    <p>Tertarik bekerja sama atau sekadar menyapa? Hubungi saya lewat:</p>
    <div class="grid">
      ${D.contact.map(c => `
        <a class="card link" href="${c.link}" target="_blank" rel="noopener">
          <small>${c.label}</small>
          <b>${c.value}</b>
        </a>`).join('')}
    </div>`;
}
