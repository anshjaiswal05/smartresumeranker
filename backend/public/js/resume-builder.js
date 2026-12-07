// Smart Resume Ranker - Interactive Resume Builder Logic
const DRAFT_STORAGE_KEY = 'srr_resume_builder_draft';

const TEMPLATE_LABELS = {
  'modern': 'Modern Template',
  'professional': 'Professional Template',
  'minimal': 'Minimal Template',
  'software-engineer': 'Software Engineer Template',
  'fresher': 'Fresher Template',
  'ats-friendly': 'ATS Friendly Template'
};

let hasLocalEdits = false;

let resumeState = {
  template: 'modern',
  personalInfo: {
    fullName: 'Alex Developer',
    email: 'alex.developer@example.com',
    phone: '+91 98765 43210',
    address: 'Bengaluru, India',
    designation: 'Senior Full Stack Engineer',
    githubUrl: 'https://github.com/alexdev',
    linkedinUrl: 'https://linkedin.com/in/alexdev',
    portfolioUrl: 'https://alexdev.io'
  },
  summary: 'Results-driven software engineer with extensive experience developing scalable web applications, RESTful microservices, and high-performance cloud architectures. Proven record of enhancing system reliability and accelerating feature delivery.',
  experience: [
    {
      id: 'exp-1',
      role: 'Full Stack Engineer',
      company: 'Innovatech Labs',
      location: 'Bengaluru, India',
      startDate: '2022',
      endDate: 'Present',
      description: 'Architected microservices handling 2M+ requests daily using Node.js and Redis.\nRefactored frontend architecture resulting in 40% reduction in initial bundle size.'
    }
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.Tech in Computer Science',
      institution: 'National Institute of Technology',
      location: 'India',
      year: '2022',
      score: '8.6 CGPA'
    }
  ],
  skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'Docker', 'AWS', 'Git', 'REST APIs'],
  projects: [
    {
      id: 'proj-1',
      title: 'Smart Resume Ranker Platform',
      technologies: 'Node.js, Express, Firebase, Gemini AI',
      link: 'https://github.com/alexdev/smart-resume-ranker',
      description: 'Engineered an automated career preparation platform providing deterministic ATS scoring, skill gap detection, and AI interview simulations.'
    }
  ],
  certifications: [
    { id: 'cert-1', name: 'AWS Certified Solutions Architect', issuer: 'Amazon Web Services', year: '2024' }
  ],
  achievements: [
    { id: 'ach-1', text: 'Awarded Engineering Excellence Award for delivering zero-downtime database migration.' }
  ],
  languages: ['English (Fluent)', 'Hindi (Native)']
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHref(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(raw)) return `https://${raw}`;
  return '';
}

function renderDescriptionHtml(text) {
  const raw = String(text || '').trim();
  if (!raw) return '';
  const lines = raw
    .split(/\r?\n/)
    .map(line => line.replace(/^[\u2022\-*]\s*/, '').trim())
    .filter(Boolean);

  if (lines.length > 1) {
    return `<ul class="item-bullets">${lines.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul>`;
  }
  return `<p class="item-desc">${escapeHtml(lines[0] || raw)}</p>`;
}

function saveDraftToLocalStorage() {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(resumeState));
  } catch (e) {}
}

function mergeResumeState(incoming) {
  if (!incoming || typeof incoming !== 'object') return;
  resumeState = {
    ...resumeState,
    ...incoming,
    personalInfo: {
      ...resumeState.personalInfo,
      ...(incoming.personalInfo || {})
    },
    experience: Array.isArray(incoming.experience) ? incoming.experience : resumeState.experience,
    education: Array.isArray(incoming.education) ? incoming.education : resumeState.education,
    projects: Array.isArray(incoming.projects) ? incoming.projects : resumeState.projects,
    certifications: Array.isArray(incoming.certifications) ? incoming.certifications : resumeState.certifications,
    achievements: Array.isArray(incoming.achievements) ? incoming.achievements : resumeState.achievements,
    skills: Array.isArray(incoming.skills) ? incoming.skills : resumeState.skills,
    languages: Array.isArray(incoming.languages) ? incoming.languages : resumeState.languages
  };
}

function hydrateInitialState() {
  try {
    const draftRaw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (draftRaw) {
      mergeResumeState(JSON.parse(draftRaw));
      return;
    }

    const user = JSON.parse(localStorage.getItem('srr_user') || '{}');
    if (user.fullName || user.name || user.email) {
      resumeState.personalInfo = {
        ...resumeState.personalInfo,
        fullName: user.fullName || user.name || resumeState.personalInfo.fullName,
        email: user.email || resumeState.personalInfo.email,
        phone: user.phone || resumeState.personalInfo.phone,
        address: user.address || resumeState.personalInfo.address,
        designation: user.designation || resumeState.personalInfo.designation,
        githubUrl: user.githubUrl || resumeState.personalInfo.githubUrl,
        linkedinUrl: user.linkedinUrl || resumeState.personalInfo.linkedinUrl,
        portfolioUrl: user.portfolioUrl || resumeState.personalInfo.portfolioUrl
      };
    }
  } catch (e) {}
}

/**
 * Initialize Builder synchronously first so preview is never blank,
 * then fetch saved Firestore document in background.
 */
async function initResumeBuilder() {
  hydrateInitialState();
  populateFormFields();
  bindFormInputs();
  bindTemplateSelector();
  bindDynamicSectionButtons();
  bindPreviewModalEvents();
  renderFormLists();
  updateLivePreview();

  await loadSavedResumeData();
}

/**
 * Load saved resume data from backend
 */
async function loadSavedResumeData() {
  try {
    const res = await apiRequest('/resume-builder');
    if (res && res.data && !hasLocalEdits) {
      mergeResumeState(res.data);
      saveDraftToLocalStorage();
      populateFormFields();
      renderFormLists();
      updateLivePreview();
    }
  } catch (err) {
    console.warn('Could not load saved resume builder state:', err.message);
  }
}

/**
 * Populate standard form inputs from state
 */
function populateFormFields() {
  const p = resumeState.personalInfo || {};
  setVal('input-name', p.fullName);
  setVal('input-email', p.email);
  setVal('input-phone', p.phone);
  setVal('input-address', p.address);
  setVal('input-designation', p.designation);
  setVal('input-github', p.githubUrl);
  setVal('input-linkedin', p.linkedinUrl);
  setVal('input-portfolio', p.portfolioUrl);
  setVal('input-summary', resumeState.summary);
  setVal('input-skills', (resumeState.skills || []).join(', '));
  setVal('input-languages', (resumeState.languages || []).join(', '));

  const tBtn = document.querySelector(`[data-template="${resumeState.template}"]`);
  if (tBtn) {
    document.querySelectorAll('.template-choice-btn').forEach(b => b.classList.remove('active'));
    tBtn.classList.add('active');
  }
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val || '';
}

function onStateMutated() {
  hasLocalEdits = true;
  saveDraftToLocalStorage();
  updateLivePreview();
}

/**
 * Bind form inputs to live state & preview
 */
function bindFormInputs() {
  const pInputs = [
    { id: 'input-name', key: 'fullName' },
    { id: 'input-email', key: 'email' },
    { id: 'input-phone', key: 'phone' },
    { id: 'input-address', key: 'address' },
    { id: 'input-designation', key: 'designation' },
    { id: 'input-github', key: 'githubUrl' },
    { id: 'input-linkedin', key: 'linkedinUrl' },
    { id: 'input-portfolio', key: 'portfolioUrl' }
  ];

  pInputs.forEach(({ id, key }) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', (e) => {
        resumeState.personalInfo[key] = e.target.value;
        onStateMutated();
      });
    }
  });

  const sumEl = document.getElementById('input-summary');
  if (sumEl) {
    sumEl.addEventListener('input', (e) => {
      resumeState.summary = e.target.value;
      onStateMutated();
    });
  }

  const skillEl = document.getElementById('input-skills');
  if (skillEl) {
    skillEl.addEventListener('input', (e) => {
      resumeState.skills = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
      onStateMutated();
    });
  }

  const langEl = document.getElementById('input-languages');
  if (langEl) {
    langEl.addEventListener('input', (e) => {
      resumeState.languages = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
      onStateMutated();
    });
  }

  const saveBtn = document.getElementById('btn-save-resume');
  if (saveBtn) {
    saveBtn.addEventListener('click', saveResumeData);
  }

  const previewBtn = document.getElementById('btn-preview-pdf');
  if (previewBtn) {
    previewBtn.addEventListener('click', openPDFPreview);
  }

  const downloadBtn = document.getElementById('btn-download-pdf');
  if (downloadBtn) {
    downloadBtn.addEventListener('click', downloadResumePDF);
  }
}

/**
 * Template Selection
 */
function bindTemplateSelector() {
  const templateBtns = document.querySelectorAll('.template-choice-btn');
  templateBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      templateBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      resumeState.template = btn.getAttribute('data-template') || 'modern';
      onStateMutated();
    });
  });
}

/**
 * Dynamic sections (Add/Delete Experience, Education, Projects, Certifications, Achievements)
 */
function bindDynamicSectionButtons() {
  const addExpBtn = document.getElementById('btn-add-experience');
  if (addExpBtn) {
    addExpBtn.addEventListener('click', () => {
      resumeState.experience.push({
        id: 'exp-' + Date.now(),
        role: 'Job Title',
        company: 'Company Name',
        location: 'Location',
        startDate: '2023',
        endDate: 'Present',
        description: 'Key accomplishment or responsibility.'
      });
      renderFormLists();
      onStateMutated();
    });
  }

  const addEduBtn = document.getElementById('btn-add-education');
  if (addEduBtn) {
    addEduBtn.addEventListener('click', () => {
      resumeState.education.push({
        id: 'edu-' + Date.now(),
        degree: 'Degree / Program',
        institution: 'University / College',
        location: 'City, Country',
        year: '2024',
        score: 'Grade / GPA'
      });
      renderFormLists();
      onStateMutated();
    });
  }

  const addProjBtn = document.getElementById('btn-add-project');
  if (addProjBtn) {
    addProjBtn.addEventListener('click', () => {
      resumeState.projects.push({
        id: 'proj-' + Date.now(),
        title: 'Project Name',
        technologies: 'Stack / Technologies',
        link: 'https://github.com/...',
        description: 'Project goals, features, and key engineering metrics achieved.'
      });
      renderFormLists();
      onStateMutated();
    });
  }

  const addCertBtn = document.getElementById('btn-add-certification');
  if (addCertBtn) {
    addCertBtn.addEventListener('click', () => {
      resumeState.certifications.push({
        id: 'cert-' + Date.now(),
        name: 'Certificate Name',
        issuer: 'Issuing Organization',
        year: '2024'
      });
      renderFormLists();
      onStateMutated();
    });
  }

  const addAchBtn = document.getElementById('btn-add-achievement');
  if (addAchBtn) {
    addAchBtn.addEventListener('click', () => {
      resumeState.achievements.push({
        id: 'ach-' + Date.now(),
        text: 'Honors, prize, or noteworthy professional milestone.'
      });
      renderFormLists();
      onStateMutated();
    });
  }
}

/**
 * Render editable list items in form
 */
function renderFormLists() {
  const expContainer = document.getElementById('experience-items-container');
  if (expContainer) {
    expContainer.innerHTML = (resumeState.experience || []).map((exp, idx) => `
      <div class="dynamic-entry-card" data-id="${escapeHtml(exp.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Experience #${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="deleteExperience('${escapeHtml(exp.id)}')">Remove</button>
        </div>
        <div class="grid-cols-2">
          <input type="text" class="form-control" placeholder="Role / Title" value="${escapeHtml(exp.role)}" oninput="updateExpField('${escapeHtml(exp.id)}', 'role', this.value)">
          <input type="text" class="form-control" placeholder="Company" value="${escapeHtml(exp.company)}" oninput="updateExpField('${escapeHtml(exp.id)}', 'company', this.value)">
        </div>
        <div class="grid-cols-2" style="margin-top:8px;">
          <input type="text" class="form-control" placeholder="Dates (e.g. 2022 - Present)" value="${escapeHtml([exp.startDate, exp.endDate].filter(Boolean).join(' - '))}" oninput="updateExpDates('${escapeHtml(exp.id)}', this.value)">
          <input type="text" class="form-control" placeholder="Location" value="${escapeHtml(exp.location)}" oninput="updateExpField('${escapeHtml(exp.id)}', 'location', this.value)">
        </div>
        <textarea class="form-control" style="margin-top:8px;min-height:70px;" placeholder="Bullet points (one per line)" oninput="updateExpField('${escapeHtml(exp.id)}', 'description', this.value)">${escapeHtml(exp.description)}</textarea>
      </div>
    `).join('');
  }

  const eduContainer = document.getElementById('education-items-container');
  if (eduContainer) {
    eduContainer.innerHTML = (resumeState.education || []).map((edu, idx) => `
      <div class="dynamic-entry-card" data-id="${escapeHtml(edu.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Education #${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="deleteEducation('${escapeHtml(edu.id)}')">Remove</button>
        </div>
        <div class="grid-cols-2">
          <input type="text" class="form-control" placeholder="Degree" value="${escapeHtml(edu.degree)}" oninput="updateEduField('${escapeHtml(edu.id)}', 'degree', this.value)">
          <input type="text" class="form-control" placeholder="Institution" value="${escapeHtml(edu.institution)}" oninput="updateEduField('${escapeHtml(edu.id)}', 'institution', this.value)">
        </div>
        <div class="grid-cols-3" style="margin-top:8px;">
          <input type="text" class="form-control" placeholder="Graduation Year" value="${escapeHtml(edu.year)}" oninput="updateEduField('${escapeHtml(edu.id)}', 'year', this.value)">
          <input type="text" class="form-control" placeholder="CGPA / Score" value="${escapeHtml(edu.score)}" oninput="updateEduField('${escapeHtml(edu.id)}', 'score', this.value)">
          <input type="text" class="form-control" placeholder="Location" value="${escapeHtml(edu.location)}" oninput="updateEduField('${escapeHtml(edu.id)}', 'location', this.value)">
        </div>
      </div>
    `).join('');
  }

  const projContainer = document.getElementById('project-items-container');
  if (projContainer) {
    projContainer.innerHTML = (resumeState.projects || []).map((proj, idx) => `
      <div class="dynamic-entry-card" data-id="${escapeHtml(proj.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Project #${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="deleteProject('${escapeHtml(proj.id)}')">Remove</button>
        </div>
        <div class="grid-cols-2">
          <input type="text" class="form-control" placeholder="Project Title" value="${escapeHtml(proj.title)}" oninput="updateProjField('${escapeHtml(proj.id)}', 'title', this.value)">
          <input type="text" class="form-control" placeholder="Tech Stack" value="${escapeHtml(proj.technologies)}" oninput="updateProjField('${escapeHtml(proj.id)}', 'technologies', this.value)">
        </div>
        <input type="text" class="form-control" style="margin-top:8px;" placeholder="Project Link / GitHub" value="${escapeHtml(proj.link)}" oninput="updateProjField('${escapeHtml(proj.id)}', 'link', this.value)">
        <textarea class="form-control" style="margin-top:8px;min-height:60px;" placeholder="Description (one bullet per line)" oninput="updateProjField('${escapeHtml(proj.id)}', 'description', this.value)">${escapeHtml(proj.description)}</textarea>
      </div>
    `).join('');
  }

  const certContainer = document.getElementById('certification-items-container');
  if (certContainer) {
    certContainer.innerHTML = (resumeState.certifications || []).map((cert, idx) => `
      <div class="dynamic-entry-card" data-id="${escapeHtml(cert.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Certification #${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="deleteCertification('${escapeHtml(cert.id)}')">Remove</button>
        </div>
        <div class="grid-cols-3">
          <input type="text" class="form-control" placeholder="Certificate Name" value="${escapeHtml(cert.name)}" oninput="updateCertField('${escapeHtml(cert.id)}', 'name', this.value)">
          <input type="text" class="form-control" placeholder="Issuer" value="${escapeHtml(cert.issuer)}" oninput="updateCertField('${escapeHtml(cert.id)}', 'issuer', this.value)">
          <input type="text" class="form-control" placeholder="Year" value="${escapeHtml(cert.year)}" oninput="updateCertField('${escapeHtml(cert.id)}', 'year', this.value)">
        </div>
      </div>
    `).join('');
  }

  const achContainer = document.getElementById('achievement-items-container');
  if (achContainer) {
    achContainer.innerHTML = (resumeState.achievements || []).map((ach, idx) => `
      <div class="dynamic-entry-card" data-id="${escapeHtml(ach.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>Achievement #${idx + 1}</strong>
          <button type="button" class="btn btn-sm btn-danger" onclick="deleteAchievement('${escapeHtml(ach.id)}')">Remove</button>
        </div>
        <input type="text" class="form-control" placeholder="Describe achievement or award" value="${escapeHtml(ach.text)}" oninput="updateAchField('${escapeHtml(ach.id)}', this.value)">
      </div>
    `).join('');
  }
}

// Global update handlers for dynamic lists
window.updateExpField = (id, key, val) => {
  const item = resumeState.experience.find(e => e.id === id);
  if (item) { item[key] = val; onStateMutated(); }
};
window.updateExpDates = (id, val) => {
  const item = resumeState.experience.find(e => e.id === id);
  if (item) {
    const parts = val.split(/[-–—]/);
    item.startDate = parts[0] ? parts[0].trim() : '';
    item.endDate = parts.length > 1 ? parts.slice(1).join('-').trim() : '';
    onStateMutated();
  }
};
window.deleteExperience = (id) => {
  resumeState.experience = resumeState.experience.filter(e => e.id !== id);
  renderFormLists();
  onStateMutated();
};

window.updateEduField = (id, key, val) => {
  const item = resumeState.education.find(e => e.id === id);
  if (item) { item[key] = val; onStateMutated(); }
};
window.deleteEducation = (id) => {
  resumeState.education = resumeState.education.filter(e => e.id !== id);
  renderFormLists();
  onStateMutated();
};

window.updateProjField = (id, key, val) => {
  const item = resumeState.projects.find(p => p.id === id);
  if (item) { item[key] = val; onStateMutated(); }
};
window.deleteProject = (id) => {
  resumeState.projects = resumeState.projects.filter(p => p.id !== id);
  renderFormLists();
  onStateMutated();
};

window.updateCertField = (id, key, val) => {
  const item = resumeState.certifications.find(c => c.id === id);
  if (item) { item[key] = val; onStateMutated(); }
};
window.deleteCertification = (id) => {
  resumeState.certifications = resumeState.certifications.filter(c => c.id !== id);
  renderFormLists();
  onStateMutated();
};

window.updateAchField = (id, val) => {
  const item = resumeState.achievements.find(a => a.id === id);
  if (item) { item.text = val; onStateMutated(); }
};
window.deleteAchievement = (id) => {
  resumeState.achievements = resumeState.achievements.filter(a => a.id !== id);
  renderFormLists();
  onStateMutated();
};

function buildResumeMarkup(templateName) {
  const p = resumeState.personalInfo || {};
  const isATS = templateName === 'ats-friendly';

  const contactItems = [
    p.email ? `<span class="resume-contact-item">${isATS ? '' : '✉ '}<span>${escapeHtml(p.email)}</span></span>` : '',
    p.phone ? `<span class="resume-contact-item">${isATS ? '' : '☎ '}<span>${escapeHtml(p.phone)}</span></span>` : '',
    p.address ? `<span class="resume-contact-item">${isATS ? '' : '📍 '}<span>${escapeHtml(p.address)}</span></span>` : '',
    sanitizeHref(p.linkedinUrl) ? `<span class="resume-contact-item"><a href="${escapeHtml(sanitizeHref(p.linkedinUrl))}" target="_blank" rel="noopener">LinkedIn</a></span>` : '',
    sanitizeHref(p.githubUrl) ? `<span class="resume-contact-item"><a href="${escapeHtml(sanitizeHref(p.githubUrl))}" target="_blank" rel="noopener">GitHub</a></span>` : '',
    sanitizeHref(p.portfolioUrl) ? `<span class="resume-contact-item"><a href="${escapeHtml(sanitizeHref(p.portfolioUrl))}" target="_blank" rel="noopener">Portfolio</a></span>` : ''
  ].filter(Boolean).join('<span aria-hidden="true"> &bull; </span>');

  const experienceList = (resumeState.experience || []).filter(exp => exp.role || exp.company || exp.description);
  const experienceHtml = experienceList.map(exp => {
    const dateRange = [exp.startDate, exp.endDate].filter(Boolean).join(' – ');
    return `
      <div class="resume-item">
        <div class="item-header">
          <span class="item-title">${escapeHtml(exp.role || 'Role')}</span>
          ${dateRange ? `<span class="item-date">${escapeHtml(dateRange)}</span>` : ''}
        </div>
        ${(exp.company || exp.location) ? `
          <div class="item-subheader">
            <span class="item-company">${escapeHtml(exp.company)}</span>
            <span class="item-location">${escapeHtml(exp.location)}</span>
          </div>
        ` : ''}
        ${renderDescriptionHtml(exp.description)}
      </div>
    `;
  }).join('');

  const educationList = (resumeState.education || []).filter(edu => edu.degree || edu.institution);
  const educationHtml = educationList.map(edu => `
    <div class="resume-item">
      <div class="item-header">
        <span class="item-title">${escapeHtml(edu.degree || 'Degree')}</span>
        ${edu.year ? `<span class="item-date">${escapeHtml(edu.year)}</span>` : ''}
      </div>
      ${(edu.institution || edu.score || edu.location) ? `
        <div class="item-subheader">
          <span class="item-company">${escapeHtml([edu.institution, edu.location].filter(Boolean).join(', '))}</span>
          <span class="item-location">${edu.score ? `Score: ${escapeHtml(edu.score)}` : ''}</span>
        </div>
      ` : ''}
    </div>
  `).join('');

  const projectsList = (resumeState.projects || []).filter(proj => proj.title || proj.description);
  const projectsHtml = projectsList.map(proj => {
    const safeLink = sanitizeHref(proj.link);
    return `
      <div class="resume-item">
        <div class="item-header">
          <span class="item-title">${escapeHtml(proj.title || 'Project')}</span>
          ${safeLink ? `<a class="item-link" href="${escapeHtml(safeLink)}" target="_blank" rel="noopener">View Project</a>` : ''}
        </div>
        ${proj.technologies ? `
          <div class="item-subheader">
            <span class="item-tech">Tech Stack: ${escapeHtml(proj.technologies)}</span>
          </div>
        ` : ''}
        ${renderDescriptionHtml(proj.description)}
      </div>
    `;
  }).join('');

  const certsList = (resumeState.certifications || []).filter(c => c.name || c.issuer);
  const certsHtml = certsList.map(c => `
    <div class="resume-item">
      <div class="item-header">
        <span class="item-title">${escapeHtml(c.name)}</span>
        ${c.year ? `<span class="item-date">${escapeHtml(c.year)}</span>` : ''}
      </div>
      ${c.issuer ? `<div class="item-subheader"><span>${escapeHtml(c.issuer)}</span></div>` : ''}
    </div>
  `).join('');

  const achList = (resumeState.achievements || []).map(a => String(a.text || '').trim()).filter(Boolean);
  const achHtml = achList.length
    ? `<ul class="item-bullets">${achList.map(text => `<li>${escapeHtml(text)}</li>`).join('')}</ul>`
    : '';

  const skillsList = (resumeState.skills || []).filter(Boolean);
  const skillsBlock = skillsList.length
    ? (isATS
        ? `<div class="res-inline-skills">${skillsList.map(escapeHtml).join(', ')}</div>`
        : `<div class="skills-wrap">${skillsList.map(s => `<span class="res-skill-pill">${escapeHtml(s)}</span>`).join('')}</div>`)
    : '';

  const langsList = (resumeState.languages || []).filter(Boolean);
  const langsHtml = langsList.length
    ? `<div class="res-inline-skills">${langsList.map(escapeHtml).join(' &bull; ')}</div>`
    : '';

  const sections = {
    summary: resumeState.summary && resumeState.summary.trim() ? `
      <section class="resume-section">
        <h2 class="section-heading">Professional Summary</h2>
        <p class="summary-text">${escapeHtml(resumeState.summary.trim())}</p>
      </section>
    ` : '',
    skills: skillsBlock ? `
      <section class="resume-section">
        <h2 class="section-heading">Technical Skills</h2>
        ${skillsBlock}
      </section>
    ` : '',
    experience: experienceHtml ? `
      <section class="resume-section">
        <h2 class="section-heading">Work Experience</h2>
        <div class="items-list">${experienceHtml}</div>
      </section>
    ` : '',
    projects: projectsHtml ? `
      <section class="resume-section">
        <h2 class="section-heading">Key Projects</h2>
        <div class="items-list">${projectsHtml}</div>
      </section>
    ` : '',
    education: educationHtml ? `
      <section class="resume-section">
        <h2 class="section-heading">Education</h2>
        <div class="items-list">${educationHtml}</div>
      </section>
    ` : '',
    certifications: certsHtml ? `
      <section class="resume-section">
        <h2 class="section-heading">Certifications</h2>
        <div class="items-list">${certsHtml}</div>
      </section>
    ` : '',
    achievements: achHtml ? `
      <section class="resume-section">
        <h2 class="section-heading">Achievements</h2>
        ${achHtml}
      </section>
    ` : '',
    languages: langsHtml ? `
      <section class="resume-section">
        <h2 class="section-heading">Languages</h2>
        ${langsHtml}
      </section>
    ` : ''
  };

  // Fresher template naturally surfaces Education & Projects ahead of Experience
  const orderedKeys = templateName === 'fresher'
    ? ['summary', 'education', 'skills', 'projects', 'experience', 'certifications', 'achievements', 'languages']
    : ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'achievements', 'languages'];

  const bodySections = orderedKeys.map(k => sections[k]).join('');

  return `
    <div class="resume-header">
      <h1 class="resume-name">${escapeHtml(p.fullName || 'Your Name')}</h1>
      ${p.designation ? `<div class="resume-designation">${escapeHtml(p.designation)}</div>` : ''}
      ${contactItems ? `<div class="resume-contacts">${contactItems}</div>` : ''}
    </div>
    ${bodySections}
  `;
}

/**
 * Render Live Resume Preview according to active template
 */
function updateLivePreview() {
  const previewContainer = document.getElementById('resume-preview-document');
  if (!previewContainer) return;

  const t = resumeState.template || 'modern';
  previewContainer.className = `resume-sheet template-${t}`;
  previewContainer.innerHTML = buildResumeMarkup(t);

  const badge = document.getElementById('preview-template-badge');
  if (badge) {
    badge.textContent = TEMPLATE_LABELS[t] || 'Resume Preview';
  }

  // Keep A4 preview modal synchronized if currently open
  const modal = document.getElementById('pdf-preview-modal');
  if (modal && modal.classList.contains('open')) {
    renderModalPreviewSheet();
  }
}

function validateResumeBeforePDF() {
  const p = resumeState.personalInfo || {};
  const hasPersonal = Boolean(
    (p.fullName && p.fullName.trim()) ||
    (p.email && p.email.trim()) ||
    (p.phone && p.phone.trim())
  );
  const hasSections = Boolean(
    (resumeState.summary && resumeState.summary.trim()) ||
    (resumeState.skills && resumeState.skills.length > 0) ||
    (resumeState.experience && resumeState.experience.length > 0) ||
    (resumeState.projects && resumeState.projects.length > 0) ||
    (resumeState.education && resumeState.education.length > 0)
  );

  if (!hasPersonal && !hasSections) {
    return {
      valid: false,
      reason: 'Please enter at least your name or resume details before generating a PDF.'
    };
  }

  const previewEl = document.getElementById('resume-preview-document');
  if (!previewEl || previewEl.innerText.trim().length === 0) {
    return {
      valid: false,
      reason: 'Resume preview failed to render content. Please verify your entered details.'
    };
  }

  const rect = previewEl.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return {
      valid: false,
      reason: 'Resume preview container has zero dimensions and cannot be exported yet.'
    };
  }

  return { valid: true };
}

function renderModalPreviewSheet() {
  const mount = document.getElementById('pdf-modal-sheet-mount');
  if (!mount) return;
  const t = resumeState.template || 'modern';
  mount.className = `pdf-a4-paper resume-sheet template-${t}`;
  mount.innerHTML = buildResumeMarkup(t);

  requestAnimationFrame(() => {
    const estimateBadge = document.getElementById('pdf-page-estimate');
    if (estimateBadge) {
      // 297mm A4 printable height (~1020px content height after margins at 96dpi)
      const estimatedPages = Math.max(1, Math.ceil(mount.scrollHeight / 1040));
      estimateBadge.textContent = `A4 Portrait • ~${estimatedPages} Page${estimatedPages > 1 ? 's' : ''}`;
    }
  });
}

function openPDFPreview() {
  try {
    updateLivePreview();
    const check = validateResumeBeforePDF();
    if (!check.valid) {
      showToast(check.reason, 'error');
      return;
    }

    const modal = document.getElementById('pdf-preview-modal');
    if (!modal) {
      showToast('PDF preview modal is unavailable on this page.', 'error');
      return;
    }

    renderModalPreviewSheet();
    modal.classList.add('open');
  } catch (err) {
    console.error('PDF preview error:', err);
    showToast('Unable to open PDF preview: ' + err.message, 'error');
  }
}

function closePDFPreview() {
  const modal = document.getElementById('pdf-preview-modal');
  if (modal) {
    modal.classList.remove('open');
  }
}

function bindPreviewModalEvents() {
  const closeBtn = document.getElementById('btn-close-pdf-modal');
  const modal = document.getElementById('pdf-preview-modal');
  const modalDownloadBtn = document.getElementById('btn-modal-download-pdf');
  const modalPrintBtn = document.getElementById('btn-modal-print-pdf');

  if (closeBtn) {
    closeBtn.addEventListener('click', closePDFPreview);
  }
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closePDFPreview();
    });
  }
  if (modalDownloadBtn) {
    modalDownloadBtn.addEventListener('click', downloadResumePDF);
  }
  if (modalPrintBtn) {
    modalPrintBtn.addEventListener('click', printResumeDocument);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePDFPreview();
  });
}

async function waitForRenderReadiness(container) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(images.map(img => {
    if (img.complete) return Promise.resolve();
    return new Promise(resolve => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }));

  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

/**
 * Save resume state to Firestore backend
 */
async function saveResumeData() {
  const saveBtn = document.getElementById('btn-save-resume');
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span class="spinner"></span> Saving...';
  }

  try {
    saveDraftToLocalStorage();
    const res = await apiRequest('/resume-builder/save', {
      method: 'POST',
      body: JSON.stringify(resumeState)
    });

    if (res && res.success) {
      showToast('Resume saved to your account successfully!', 'success');
    } else {
      throw new Error((res && res.message) || 'Unknown save error');
    }
  } catch (error) {
    showToast('Failed to save resume: ' + error.message, 'error');
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '💾 Save Resume';
    }
  }
}

function toPdfSafeText(str) {
  return String(str ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

const TEMPLATE_PDF_THEMES = {
  'modern': {
    font: 'helvetica',
    accent: [37, 99, 235],
    heading: [30, 58, 138],
    pillBg: [239, 246, 255],
    pillBorder: [191, 219, 254],
    pillText: [30, 64, 175],
    centered: false,
    leftBar: true,
    plainSkills: false,
    uppercaseHeadings: false
  },
  'professional': {
    font: 'times',
    accent: [15, 23, 42],
    heading: [15, 23, 42],
    pillBg: [241, 245, 249],
    pillBorder: [203, 213, 225],
    pillText: [15, 23, 42],
    centered: true,
    leftBar: false,
    plainSkills: false,
    uppercaseHeadings: false
  },
  'minimal': {
    font: 'helvetica',
    accent: [156, 163, 175],
    heading: [17, 24, 39],
    pillBg: [249, 250, 251],
    pillBorder: [209, 213, 219],
    pillText: [17, 24, 39],
    centered: false,
    leftBar: false,
    plainSkills: false,
    uppercaseHeadings: false
  },
  'software-engineer': {
    font: 'helvetica',
    accent: [2, 132, 199],
    heading: [3, 105, 161],
    pillBg: [240, 249, 255],
    pillBorder: [186, 230, 253],
    pillText: [3, 105, 161],
    centered: false,
    leftBar: false,
    plainSkills: false,
    uppercaseHeadings: false
  },
  'fresher': {
    font: 'helvetica',
    accent: [5, 150, 105],
    heading: [4, 120, 87],
    pillBg: [236, 253, 245],
    pillBorder: [167, 243, 208],
    pillText: [6, 95, 70],
    centered: false,
    leftBar: false,
    plainSkills: false,
    uppercaseHeadings: false
  },
  'ats-friendly': {
    font: 'helvetica',
    accent: [0, 0, 0],
    heading: [0, 0, 0],
    pillBg: [255, 255, 255],
    pillBorder: [0, 0, 0],
    pillText: [0, 0, 0],
    centered: false,
    leftBar: false,
    plainSkills: true,
    uppercaseHeadings: true
  }
};

/**
 * Generate a native vector-text A4 PDF using jsPDF (100% selectable, searchable, ATS-compatible)
 */
function buildVectorResumePDF() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    throw new Error('PDF engine failed to initialize. Please use Print (Save as PDF) or refresh the page.');
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  const t = resumeState.template || 'modern';
  const cfg = TEMPLATE_PDF_THEMES[t] || TEMPLATE_PDF_THEMES.modern;
  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 15;
  const marginTop = 14;
  const marginBottom = 14;
  const contentWidth = pageWidth - marginX * 2;
  const maxY = pageHeight - marginBottom;

  function paintWhitePage() {
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  }

  paintWhitePage();
  let y = marginTop;

  function ensureSpace(neededMm) {
    if (y + neededMm > maxY) {
      doc.addPage('a4', 'portrait');
      paintWhitePage();
      y = marginTop;
    }
  }

  function drawSectionHeading(title) {
    ensureSpace(16);
    y += 3.5;
    doc.setFont(cfg.font, 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...cfg.heading);
    const label = toPdfSafeText(title).toUpperCase();
    if (cfg.centered) {
      doc.text(label, pageWidth / 2, y, { align: 'center' });
    } else {
      doc.text(label, marginX, y);
    }
    y += 1.6;
    doc.setDrawColor(...cfg.accent);
    doc.setLineWidth(t === 'ats-friendly' || t === 'minimal' ? 0.35 : 0.5);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 4.5;
  }

  function drawWrappedText(text, x, width, fontSize, style = 'normal', color = [55, 65, 81], lineHeight = 4.3) {
    const clean = toPdfSafeText(text);
    if (!clean) return;
    doc.setFont(cfg.font, style);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(clean, width);
    for (const line of lines) {
      ensureSpace(lineHeight + 1);
      doc.text(line, x, y);
      y += lineHeight;
    }
  }

  // Header
  const p = resumeState.personalInfo || {};
  const headerStartY = y;
  const fullName = toPdfSafeText(p.fullName || 'Your Name');
  const displayName = cfg.uppercaseHeadings ? fullName.toUpperCase() : fullName;

  doc.setFont(cfg.font, 'bold');
  doc.setFontSize(18);
  doc.setTextColor(17, 24, 39);
  const nameX = cfg.centered ? pageWidth / 2 : (cfg.leftBar ? marginX + 4 : marginX);
  doc.text(displayName, nameX, y, cfg.centered ? { align: 'center' } : undefined);
  y += 5.5;

  if (p.designation && p.designation.trim()) {
    doc.setFont(t === 'software-engineer' ? 'courier' : cfg.font, 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...cfg.accent);
    doc.text(toPdfSafeText(p.designation), nameX, y, cfg.centered ? { align: 'center' } : undefined);
    y += 5;
  }

  const contacts = [
    p.email ? toPdfSafeText(p.email) : '',
    p.phone ? toPdfSafeText(p.phone) : '',
    p.address ? toPdfSafeText(p.address) : '',
    sanitizeHref(p.linkedinUrl) ? `LinkedIn: ${toPdfSafeText(p.linkedinUrl)}` : '',
    sanitizeHref(p.githubUrl) ? `GitHub: ${toPdfSafeText(p.githubUrl)}` : '',
    sanitizeHref(p.portfolioUrl) ? `Portfolio: ${toPdfSafeText(p.portfolioUrl)}` : ''
  ].filter(Boolean);

  if (contacts.length > 0) {
    const contactLine = contacts.join('  |  ');
    doc.setFont(cfg.font, 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(75, 85, 99);
    const contactWidth = cfg.leftBar ? contentWidth - 4 : contentWidth;
    const contactLines = doc.splitTextToSize(contactLine, contactWidth);
    for (const line of contactLines) {
      if (cfg.centered) {
        doc.text(line, pageWidth / 2, y, { align: 'center' });
      } else {
        doc.text(line, nameX, y);
      }
      y += 3.9;
    }
  }

  if (cfg.leftBar) {
    doc.setFillColor(...cfg.accent);
    doc.rect(marginX, headerStartY - 4.5, 1.4, Math.max(8, y - headerStartY + 2), 'F');
  }

  doc.setDrawColor(209, 213, 219);
  doc.setLineWidth(0.3);
  doc.line(marginX, y + 0.5, pageWidth - marginX, y + 0.5);
  y += 4;

  // Section renderers
  function renderSummarySection() {
    if (!resumeState.summary || !resumeState.summary.trim()) return;
    drawSectionHeading('Professional Summary');
    drawWrappedText(resumeState.summary, marginX, contentWidth, 9.5, 'normal', [55, 65, 81], 4.4);
  }

  function renderSkillsSection() {
    const skills = (resumeState.skills || []).map(toPdfSafeText).filter(Boolean);
    if (skills.length === 0) return;
    drawSectionHeading('Technical Skills');

    if (cfg.plainSkills) {
      drawWrappedText(skills.join(', '), marginX, contentWidth, 9.5, 'normal', [0, 0, 0], 4.4);
      return;
    }

    const fontForPills = t === 'software-engineer' ? 'courier' : cfg.font;
    doc.setFont(fontForPills, 'bold');
    doc.setFontSize(8.5);
    let cursorX = marginX;
    const rowHeight = 6.4;

    for (const skill of skills) {
      const pillWidth = doc.getTextWidth(skill) + 5;
      if (cursorX + pillWidth > pageWidth - marginX) {
        cursorX = marginX;
        y += rowHeight;
        ensureSpace(rowHeight + 2);
      }
      doc.setFillColor(...cfg.pillBg);
      doc.setDrawColor(...cfg.pillBorder);
      doc.setLineWidth(0.25);
      doc.roundedRect(cursorX, y - 3.6, pillWidth, 5, 1, 1, 'FD');
      doc.setTextColor(...cfg.pillText);
      doc.text(skill, cursorX + 2.5, y);
      cursorX += pillWidth + 2;
    }
    y += 5;
  }

  function renderExperienceSection() {
    const items = (resumeState.experience || []).filter(exp => exp.role || exp.company || exp.description);
    if (items.length === 0) return;
    drawSectionHeading('Work Experience');

    for (const exp of items) {
      ensureSpace(14);
      doc.setFont(cfg.font, 'bold');
      doc.setFontSize(10);
      doc.setTextColor(17, 24, 39);
      doc.text(toPdfSafeText(exp.role || 'Role'), marginX, y);

      const dateRange = toPdfSafeText([exp.startDate, exp.endDate].filter(Boolean).join(' - '));
      if (dateRange) {
        doc.setFont(cfg.font, 'bold');
        doc.setFontSize(9);
        doc.setTextColor(75, 85, 99);
        doc.text(dateRange, pageWidth - marginX, y, { align: 'right' });
      }
      y += 4.2;

      const subLeft = toPdfSafeText(exp.company || '');
      const subRight = toPdfSafeText(exp.location || '');
      if (subLeft || subRight) {
        doc.setFont(cfg.font, 'italic');
        doc.setFontSize(9);
        doc.setTextColor(75, 85, 99);
        if (subLeft) doc.text(subLeft, marginX, y);
        if (subRight) doc.text(subRight, pageWidth - marginX, y, { align: 'right' });
        y += 4.2;
      }

      if (exp.description && exp.description.trim()) {
        const lines = exp.description
          .split(/\r?\n/)
          .map(l => l.replace(/^[\u2022\-*]\s*/, '').trim())
          .filter(Boolean);
        for (const line of lines) {
          const prefix = lines.length > 1 ? '- ' : '';
          drawWrappedText(`${prefix}${line}`, marginX + (lines.length > 1 ? 2 : 0), contentWidth - (lines.length > 1 ? 2 : 0), 9.2, 'normal', [55, 65, 81], 4.2);
        }
      }
      y += 2;
    }
  }

  function renderProjectsSection() {
    const items = (resumeState.projects || []).filter(proj => proj.title || proj.description);
    if (items.length === 0) return;
    drawSectionHeading('Key Projects');

    for (const proj of items) {
      ensureSpace(12);
      doc.setFont(cfg.font, 'bold');
      doc.setFontSize(10);
      doc.setTextColor(17, 24, 39);
      doc.text(toPdfSafeText(proj.title || 'Project'), marginX, y);

      const safeLink = sanitizeHref(proj.link);
      if (safeLink) {
        doc.setFont(cfg.font, 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...cfg.accent);
        const linkLabel = 'View Project';
        const linkW = doc.getTextWidth(linkLabel);
        doc.textWithLink(linkLabel, pageWidth - marginX - linkW, y, { url: safeLink });
      }
      y += 4.2;

      if (proj.technologies && proj.technologies.trim()) {
        drawWrappedText(`Tech Stack: ${proj.technologies}`, marginX, contentWidth, 8.8, 'italic', [75, 85, 99], 4);
      }

      if (proj.description && proj.description.trim()) {
        const lines = proj.description
          .split(/\r?\n/)
          .map(l => l.replace(/^[\u2022\-*]\s*/, '').trim())
          .filter(Boolean);
        for (const line of lines) {
          const prefix = lines.length > 1 ? '- ' : '';
          drawWrappedText(`${prefix}${line}`, marginX + (lines.length > 1 ? 2 : 0), contentWidth - (lines.length > 1 ? 2 : 0), 9.2, 'normal', [55, 65, 81], 4.2);
        }
      }
      y += 2;
    }
  }

  function renderEducationSection() {
    const items = (resumeState.education || []).filter(edu => edu.degree || edu.institution);
    if (items.length === 0) return;
    drawSectionHeading('Education');

    for (const edu of items) {
      ensureSpace(11);
      doc.setFont(cfg.font, 'bold');
      doc.setFontSize(10);
      doc.setTextColor(17, 24, 39);
      doc.text(toPdfSafeText(edu.degree || 'Degree'), marginX, y);

      if (edu.year) {
        doc.setFont(cfg.font, 'bold');
        doc.setFontSize(9);
        doc.setTextColor(75, 85, 99);
        doc.text(toPdfSafeText(edu.year), pageWidth - marginX, y, { align: 'right' });
      }
      y += 4.2;

      const instLine = toPdfSafeText([edu.institution, edu.location].filter(Boolean).join(', '));
      const scoreText = edu.score ? `Score: ${toPdfSafeText(edu.score)}` : '';
      if (instLine || scoreText) {
        doc.setFont(cfg.font, 'normal');
        doc.setFontSize(9);
        doc.setTextColor(75, 85, 99);
        if (instLine) doc.text(instLine, marginX, y);
        if (scoreText) doc.text(scoreText, pageWidth - marginX, y, { align: 'right' });
        y += 4.6;
      }
    }
  }

  function renderCertificationsSection() {
    const items = (resumeState.certifications || []).filter(c => c.name || c.issuer);
    if (items.length === 0) return;
    drawSectionHeading('Certifications');

    for (const c of items) {
      ensureSpace(10);
      doc.setFont(cfg.font, 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(17, 24, 39);
      doc.text(toPdfSafeText(c.name || ''), marginX, y);
      if (c.year) {
        doc.setFont(cfg.font, 'normal');
        doc.setFontSize(9);
        doc.setTextColor(75, 85, 99);
        doc.text(toPdfSafeText(c.year), pageWidth - marginX, y, { align: 'right' });
      }
      y += 4;
      if (c.issuer) {
        drawWrappedText(c.issuer, marginX, contentWidth, 9, 'normal', [75, 85, 99], 4);
      }
    }
  }

  function renderAchievementsSection() {
    const items = (resumeState.achievements || []).map(a => toPdfSafeText(a.text)).filter(Boolean);
    if (items.length === 0) return;
    drawSectionHeading('Achievements');
    for (const item of items) {
      drawWrappedText(`- ${item}`, marginX + 2, contentWidth - 2, 9.2, 'normal', [55, 65, 81], 4.2);
    }
  }

  function renderLanguagesSection() {
    const langs = (resumeState.languages || []).map(toPdfSafeText).filter(Boolean);
    if (langs.length === 0) return;
    drawSectionHeading('Languages');
    drawWrappedText(langs.join('  |  '), marginX, contentWidth, 9.2, 'normal', [55, 65, 81], 4.2);
  }

  const sectionOrder = t === 'fresher'
    ? [renderSummarySection, renderEducationSection, renderSkillsSection, renderProjectsSection, renderExperienceSection, renderCertificationsSection, renderAchievementsSection, renderLanguagesSection]
    : [renderSummarySection, renderSkillsSection, renderExperienceSection, renderProjectsSection, renderEducationSection, renderCertificationsSection, renderAchievementsSection, renderLanguagesSection];

  sectionOrder.forEach(fn => fn());

  if (doc.getNumberOfPages() < 1) {
    throw new Error('Generated PDF contains no pages.');
  }

  return doc;
}

/**
 * Download ATS-compatible selectable-text PDF directly to user's device
 */
async function downloadResumePDF() {
  const downloadBtn = document.getElementById('btn-download-pdf');
  const modalDownloadBtn = document.getElementById('btn-modal-download-pdf');

  try {
    if (downloadBtn) {
      downloadBtn.disabled = true;
      downloadBtn.innerHTML = '<span class="spinner"></span> Generating PDF...';
    }
    if (modalDownloadBtn) {
      modalDownloadBtn.disabled = true;
      modalDownloadBtn.innerHTML = '<span class="spinner"></span> Generating PDF...';
    }

    updateLivePreview();
    const previewEl = document.getElementById('resume-preview-document');
    await waitForRenderReadiness(previewEl || document.body);

    const check = validateResumeBeforePDF();
    if (!check.valid) {
      throw new Error(check.reason);
    }

    const doc = buildVectorResumePDF();
    const pdfBytes = doc.output('arraybuffer');
    if (!pdfBytes || pdfBytes.byteLength < 800) {
      throw new Error('Generated PDF appears empty. Please check your resume fields and try again.');
    }

    const cleanName = String((resumeState.personalInfo && resumeState.personalInfo.fullName) || 'Resume')
      .trim()
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_+|_+$/g, '');
    const fileName = `${cleanName || 'Resume'}_SmartResumeRanker.pdf`;

    doc.save(fileName);
    showToast(`Downloaded ${fileName} (ATS-ready selectable text PDF)!`, 'success', 4500);
  } catch (error) {
    console.error('PDF generation failed:', error);
    showToast(error.message || 'PDF generation failed. Please try again.', 'error', 6000);
  } finally {
    if (downloadBtn) {
      downloadBtn.disabled = false;
      downloadBtn.innerHTML = '📥 Download PDF';
    }
    if (modalDownloadBtn) {
      modalDownloadBtn.disabled = false;
      modalDownloadBtn.innerHTML = '📥 Download PDF';
    }
  }
}

/**
 * Native browser print workflow (fixed A4 white layout)
 */
async function printResumeDocument() {
  const originalTitle = document.title;
  try {
    updateLivePreview();
    const previewEl = document.getElementById('resume-preview-document');
    await waitForRenderReadiness(previewEl || document.body);

    const check = validateResumeBeforePDF();
    if (!check.valid) {
      throw new Error(check.reason);
    }

    closePDFPreview();

    const cleanName = String((resumeState.personalInfo && resumeState.personalInfo.fullName) || 'Resume')
      .trim()
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_+|_+$/g, '');
    document.title = `${cleanName || 'Resume'}_SmartResumeRanker`;

    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);

    window.print();
    setTimeout(restoreTitle, 1500);
  } catch (error) {
    console.error('Print failed:', error);
    showToast(error.message || 'Unable to open print preview.', 'error');
    document.title = originalTitle;
  }
}

window.openPDFPreview = openPDFPreview;
window.buildVectorResumePDF = buildVectorResumePDF;
window.downloadResumePDF = downloadResumePDF;
window.printResumeDocument = printResumeDocument;

document.addEventListener('DOMContentLoaded', () => {
  initResumeBuilder();
});
