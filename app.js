// App State Management
let state = {
  apiKey: localStorage.getItem('gemini_api_key') || '',
  selectedModel: localStorage.getItem('gemini_model') || 'gemini-1.5-flash',
  historyList: JSON.parse(localStorage.getItem('resume_history')) || [],
  currentResumeId: null,
  selectedKeywords: []
};

// DOM References
const sidebar = document.getElementById('sidebar');
const toggleSidebarBtn = document.getElementById('toggle-sidebar-btn');
const closeSidebarBtn = document.getElementById('close-sidebar-btn');
const openSettingsBtn = document.getElementById('open-settings-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const cancelSettingsBtn = document.getElementById('cancel-settings-btn');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const settingsModal = document.getElementById('settings-modal');
const settingsApiKeyInput = document.getElementById('settings-api-key');
const settingsModelSelect = document.getElementById('settings-model');
const settingsCustomModelInput = document.getElementById('settings-custom-model');
const customModelGroup = document.getElementById('custom-model-group');

const resumeForm = document.getElementById('resume-form');
const userNameInput = document.getElementById('user-name');
const userAgeInput = document.getElementById('user-age');
const userPhoneInput = document.getElementById('user-phone');
const userEmailInput = document.getElementById('user-email');
const userExperienceText = document.getElementById('user-experience');
const generateBtn = document.getElementById('generate-btn');

const keywordCheckboxes = document.querySelectorAll('input[name="keyword"]');
const loadingState = document.getElementById('loading-state');
const emptyState = document.getElementById('empty-state');
const resultContainer = document.getElementById('result-container');

// Document Preview DOM References
const docName = document.getElementById('doc-name');
const docAge = document.getElementById('doc-age');
const docPhone = document.getElementById('doc-phone');
const docEmail = document.getElementById('doc-email');
const docCategory = document.getElementById('doc-category');
const docKeywords = document.getElementById('doc-keywords');
const docExperience = document.getElementById('doc-experience');
const docIntroduction = document.getElementById('doc-introduction');
const docDateDisplay = document.getElementById('doc-date-display');
const docApplicantName = document.getElementById('doc-applicant-name');

const copyBtn = document.getElementById('copy-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const exportCsvBtn = document.getElementById('export-csv-btn');
const historyListContainer = document.getElementById('history-list');

// Drag and Drop DOM References
const csvDropzone = document.getElementById('csv-dropzone');
const csvFileInput = document.getElementById('csv-file-input');

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  // Lucide Icons Initialization
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Pre-fill settings if they exist
  settingsApiKeyInput.value = state.apiKey;
  settingsModelSelect.value = state.selectedModel;

  // Render Initial History List
  renderHistory();

  // Setup Event Listeners
  setupEventListeners();

  // Restore last selected resume if exists
  const savedId = localStorage.getItem('current_resume_id');
  if (savedId) {
    const lastResume = state.historyList.find(item => item.id === savedId);
    if (lastResume) {
      state.currentResumeId = savedId;
      displayResume(lastResume);
      renderHistory(); // update active state in sidebar
    }
  }

  // Restore saved input draft
  restoreFormDraft();
  
  // Prompt user for API key if missing
  if (!state.apiKey) {
    openSettings();
  }
});

// Event Listeners Setup
function setupEventListeners() {
  // Sidebar toggles
  toggleSidebarBtn.addEventListener('click', () => sidebar.classList.add('open'));
  closeSidebarBtn.addEventListener('click', () => sidebar.classList.remove('open'));

  // Settings Modal toggles
  openSettingsBtn.addEventListener('click', openSettings);
  closeSettingsBtn.addEventListener('click', closeSettings);
  cancelSettingsBtn.addEventListener('click', closeSettings);
  saveSettingsBtn.addEventListener('click', saveSettings);

  // Model selection custom input toggle
  settingsModelSelect.addEventListener('change', () => {
    if (settingsModelSelect.value === 'custom') {
      customModelGroup.classList.remove('hidden');
      settingsCustomModelInput.focus();
    } else {
      customModelGroup.classList.add('hidden');
    }
  });

  // Strength Keywords restriction (Max 4)
  keywordCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', handleKeywordChange);
  });

  // Auto-save form inputs draft on change/input
  userNameInput.addEventListener('input', saveFormDraft);
  userAgeInput.addEventListener('input', saveFormDraft);
  userPhoneInput.addEventListener('input', saveFormDraft);
  userEmailInput.addEventListener('input', saveFormDraft);
  userExperienceText.addEventListener('input', saveFormDraft);

  document.querySelectorAll('input[name="category"]').forEach(radio => {
    radio.addEventListener('change', saveFormDraft);
  });

  keywordCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', saveFormDraft);
  });

  // Form Submission
  resumeForm.addEventListener('submit', handleFormSubmit);

  // Resume Action Buttons
  copyBtn.addEventListener('click', copyResumeToClipboard);
  downloadPdfBtn.addEventListener('click', downloadResumePDF);
  exportCsvBtn.addEventListener('click', exportHistoryToCSV);

  // CSV Drag & Drop
  csvDropzone.addEventListener('click', () => csvFileInput.click());
  csvFileInput.addEventListener('change', handleCsvFileSelect);
  
  csvDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    csvDropzone.classList.add('dragover');
  });
  csvDropzone.addEventListener('dragleave', () => {
    csvDropzone.classList.remove('dragover');
  });
  csvDropzone.addEventListener('drop', handleCsvDrop);
}

// Modal Controllers
function openSettings() {
  settingsApiKeyInput.value = state.apiKey;
  
  // Check if stored model belongs to standard select options
  const standardOptions = Array.from(settingsModelSelect.options).map(opt => opt.value);
  if (standardOptions.includes(state.selectedModel) && state.selectedModel !== 'custom') {
    settingsModelSelect.value = state.selectedModel;
    customModelGroup.classList.add('hidden');
  } else {
    settingsModelSelect.value = 'custom';
    settingsCustomModelInput.value = state.selectedModel;
    customModelGroup.classList.remove('hidden');
  }
  
  settingsModal.classList.remove('hidden');
}

function closeSettings() {
  settingsModal.classList.add('hidden');
}

function saveSettings() {
  const key = settingsApiKeyInput.value.trim();
  let model = settingsModelSelect.value;
  
  if (model === 'custom') {
    model = settingsCustomModelInput.value.trim();
    if (!model) {
      alert('직접 입력할 모델명을 작성해 주세요. 기본값인 gemini-1.5-flash로 대체합니다.');
      model = 'gemini-1.5-flash';
    }
  }
  
  if (key && !key.startsWith('AIzaSy') && !key.startsWith('AQ')) {
    if (!confirm('입력하신 API 키가 Google Gemini API 형식("AIzaSy..." 또는 "AQ..."로 시작)과 다릅니다. 이 키를 그대로 저장하시겠습니까?\n(OpenAI 등의 다른 API 키는 사용할 수 없습니다.)')) {
      return;
    }
  }

  state.apiKey = key;
  state.selectedModel = model;
  
  localStorage.setItem('gemini_api_key', key);
  localStorage.setItem('gemini_model', model);
  
  closeSettings();
  alert('설정이 안전하게 저장되었습니다.');
}

// Checkbox Limit controller
function handleKeywordChange() {
  const checked = Array.from(keywordCheckboxes).filter(cb => cb.checked);
  
  if (checked.length > 4) {
    this.checked = false;
    alert('강점 키워드는 최대 4개까지만 선택할 수 있습니다.');
    return;
  }
  
  state.selectedKeywords = checked.map(cb => cb.value);
}

// Form Submission Handler
async function handleFormSubmit(e) {
  e.preventDefault();
  
  // Validation
  if (!state.apiKey) {
    alert('먼저 우측 상단의 [API 설정] 버튼을 눌러 Gemini API 키를 입력해 주세요.');
    openSettings();
    return;
  }

  if (!state.apiKey.startsWith('AIzaSy') && !state.apiKey.startsWith('AQ')) {
    if (!confirm('현재 저장된 API 키가 Google Gemini API 형식("AIzaSy..." 또는 "AQ...")이 아닙니다. 계속 진행하시겠습니까?')) {
      openSettings();
      return;
    }
  }

  const name = userNameInput.value.trim();
  const age = userAgeInput.value.trim();
  const phone = userPhoneInput.value.trim();
  const email = userEmailInput.value.trim();
  const categoryEl = document.querySelector('input[name="category"]:checked');
  const category = categoryEl ? categoryEl.value : '기타 아르바이트';
  
  // Gather keywords directly from DOM on submit for 100% reliability
  const keywords = Array.from(document.querySelectorAll('input[name="keyword"]:checked')).map(cb => cb.value);
  const experience = userExperienceText.value.trim();

  if (!name || !age || !phone || !email) {
    alert('필수 입력 항목(*)을 모두 작성해 주세요.');
    return;
  }

  if (keywords.length === 0) {
    alert('최소 1개 이상의 강점 키워드를 선택해 주세요.');
    return;
  }

  // Show Loading State
  showLoading(true);

  try {
    const aiContent = await generateResumeWithAI({ name, age, phone, email, category, keywords, experience });
    
    // Create new resume object
    const newResume = {
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      name,
      age,
      phone,
      email,
      category,
      keywords: keywords.join(','),
      experience: experience || '등록된 경력 사항이 없습니다.',
      strengthSummary: aiContent.strengthSummary,
      careerSummary: aiContent.careerSummary,
      introduction: aiContent.introduction
    };

    // Save to State and LocalStorage
    state.historyList.unshift(newResume);
    localStorage.setItem('resume_history', JSON.stringify(state.historyList));
    state.currentResumeId = newResume.id;
    localStorage.setItem('current_resume_id', newResume.id);

    // Render Views
    renderHistory();
    displayResume(newResume);
    
    // Scroll to Result on Mobile
    if (window.innerWidth <= 768) {
      resultContainer.scrollIntoView({ behavior: 'smooth' });
    }
  } catch (error) {
    console.error('Gemini API Error:', error);
    let errorMsg = `자기소개서 생성 중 오류가 발생했습니다.\n\n[상세 에러 내용]: ${error.message}\n\n[해결 방법]:\n1. API 키가 유효한지 Google AI Studio에서 다시 확인해 주세요.\n2. API 키가 'AIzaSy'로 시작하는지 확인해 주세요.\n3. 인터넷 연결이 원활한지 확인해 주세요.\n4. 키보드 F12를 눌러 'Console' 탭에 표시되는 구체적인 네트워크 에러 로그를 확인하실 수 있습니다.`;
    alert(errorMsg);
  } finally {
    showLoading(false);
  }
}

// Show/Hide Loading UI
function showLoading(isLoading) {
  if (isLoading) {
    loadingState.classList.remove('hidden');
    emptyState.classList.add('hidden');
    resultContainer.classList.add('hidden');
    generateBtn.disabled = true;
    generateBtn.querySelector('span').innerText = 'AI 자기소개서 작성 중...';
  } else {
    loadingState.classList.add('hidden');
    generateBtn.disabled = false;
    generateBtn.querySelector('span').innerText = 'AI 알바 자기소개서 생성 (1분 소요)';
  }
}

// Generate Resume API request wrapper
async function generateResumeWithAI(data) {
  const { name, age, phone, email, category, keywords, experience } = data;
  
  const prompt = `당신은 아르바이트 지원자의 정보를 바탕으로 이력서 항목을 격식 있고 프로페셔널하게 다듬어주는 AI 어시스턴트입니다.
아래 정보를 분석하여 이력서 표 및 자기소개서에 들어갈 내용을 3개의 섹션으로 나누어 정확히 작성해 주세요. 
각 섹션의 시작에는 반드시 지정된 구분선(예: ---STRENGTH_SUMMARY---)을 줄바꿈하여 정확히 기입해 주셔야 합니다.

[지원자 인적사항]
이름: ${name}
나이: ${age}세
희망 아르바이트 업종: ${category}
선택한 강점 키워드: ${keywords.join(', ')}
과거 경력사항: ${experience ? experience : '경력 사항 없음 (신입)'}

[작성 요구사항]
1. ---STRENGTH_SUMMARY--- 섹션:
   - 지원자가 선택한 강점 키워드들(${keywords.join(', ')})을 바탕으로, 이력서 표의 '강점/특기 요약'란에 어울리는 매력적이고 자연스러운 한 줄 요약 문장을 만들어주세요. (예: "매사 솔선수범하는 성실함과 밝은 미소로 고객에게 긍정적인 경험을 선사하는 지원자")
   - 반드시 정돈된 한 줄의 문장만 출력하세요.
   
2. ---CAREER_SUMMARY--- 섹션:
   - 지원자가 작성한 경력사항(${experience ? experience : '없음'})을 아르바이트 이력서 경력란에 바로 기입할 수 있도록 다듬어주세요.
   - 경력이 있다면, 격식 있는 상세 업무 수행 문장(예: "매장 음료 제조, 위생 관리 및 친절한 고객 응대 업무 담당 (3개월)")으로 다듬어주세요.
   - 경력이 없는 신입인 경우, "신입의 열정으로 맡은 업무를 빠르게 습득하고 성실히 적응하겠습니다."와 같이 신뢰감을 주는 이력서용 한 줄 문장으로 다듬어주세요.
   - 반드시 정돈된 한 줄의 문장만 출력하세요.
   
3. ---INTRODUCTION--- 섹션:
   - 제목: 업종과 강점을 살린 매력적인 제목을 정해주세요. (예: [성실함과 빠른 행동력으로 매장을 빛내는 지원자, 홍길동입니다])
   - 본문은 다음 세 가지 항목으로 나누어 자연스럽고 설득력 있게 작성하세요. 각 항목의 소제목은 대괄호 [] 또는 굵은 글씨로 구분해주세요.
     - [지원 동기 및 포부] (이 일을 하고 싶은 이유와 성실히 임하겠다는 각오)
     - [성격의 장점 및 관련 강점] (선택된 키워드 '${keywords.join(', ')}'를 매장의 고객 응대 및 업무 수행에 자연스럽게 녹여내기)
     - [경험 및 자세] (경력사항이 있다면 구체적으로 어필하고, 신입이라면 성실하게 배울 준비가 되어 있음을 어필)
   - 1020 청년다운 활기참과 성실함이 느껴져야 하며, 예의 바르고 싹싹한 문체로 써주세요.

[출력 형식 가이드]
반드시 아래 형식을 그대로 지켜 한글로 출력하세요. 다른 잡담이나 설명은 생략하세요:
---STRENGTH_SUMMARY---
[AI가 만든 강점 한 줄 요약]
---CAREER_SUMMARY---
[AI가 다듬은 경력사항 한 줄]
---INTRODUCTION---
[AI가 작성한 자기소개서 본문]`;

  const url = `https://generativelanguage.googleapis.com/v1/models/${state.selectedModel}:generateContent?key=${state.apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2000
      }
    })
  });

  if (!response.ok) {
    let errorMsg = '알 수 없는 API 에러 발생';
    try {
      const errorData = await response.json();
      errorMsg = errorData.error?.message || errorMsg;
    } catch (e) {
      const rawText = await response.text().catch(() => '');
      errorMsg = `HTTP ${response.status} (${response.statusText || '네트워크 오류'}): ${rawText.slice(0, 150)}`;
    }
    throw new Error(errorMsg);
  }

  let result;
  try {
    result = await response.json();
  } catch (e) {
    throw new Error('Gemini API 응답 데이터를 해석하지 못했습니다. (JSON 파싱 에러)');
  }

  const candidate = result.candidates?.[0];
  const text = candidate?.content?.parts?.[0]?.text;
  
  if (!text) {
    const finishReason = candidate?.finishReason;
    if (finishReason && finishReason !== 'STOP') {
      throw new Error(`AI 답변 생성 차단 (원인: ${finishReason}). 입력값에 안전성 검열 대상(부적절하거나 유해한 표현)이 포함되어 있는지 확인해 주세요.`);
    }
    throw new Error('응답 데이터에 자기소개서 내용이 비어있습니다. (Gemini 정책에 의한 차단일 수 있습니다.)');
  }

  // Parse delimiters from AI response
  const strengthMatch = text.match(/---STRENGTH_SUMMARY---([\s\S]*?)---CAREER_SUMMARY---/);
  const careerMatch = text.match(/---CAREER_SUMMARY---([\s\S]*?)---INTRODUCTION---/);
  const introMatch = text.match(/---INTRODUCTION---([\s\S]*?)$/);

  const strengthSummary = strengthMatch ? strengthMatch[1].trim() : keywords.join(', ');
  const careerSummary = careerMatch ? careerMatch[1].trim() : (experience || '신입의 열정으로 임하겠습니다.');
  const introduction = introMatch ? introMatch[1].trim() : text.replace(/---[A-Z_]+---/g, '').trim();

  return {
    strengthSummary,
    careerSummary,
    introduction
  };
}

// Display Generated/Selected Resume
function displayResume(resume) {
  emptyState.classList.add('hidden');
  resultContainer.classList.remove('hidden');

  // Fill in Document Page
  docName.innerText = resume.name;
  docAge.innerText = `${resume.age}세`;
  docPhone.innerText = resume.phone;
  docEmail.innerText = resume.email;
  docCategory.innerText = resume.category;
  
  // Use AI polished strength summary if available, fallback to raw keywords
  docKeywords.innerText = resume.strengthSummary || resume.keywords.split(',').join(', ');
  
  // Use AI polished career summary if available, fallback to raw experience text
  docExperience.innerText = resume.careerSummary || resume.experience;
  
  // Format Date (Korean style YYYY년 MM월 DD일)
  const dateObj = new Date(resume.createdAt);
  const formattedDate = `${dateObj.getFullYear()}년 ${String(dateObj.getMonth() + 1).padStart(2, '0')}월 ${String(dateObj.getDate()).padStart(2, '0')}일`;
  docDateDisplay.innerText = formattedDate;
  docApplicantName.innerText = resume.name;

  // Insert Gemini generated introduction
  docIntroduction.innerHTML = formatMarkdownToHTML(resume.introduction);
}

// Simple Helper to handle bold titles and lists in Gemini text
function formatMarkdownToHTML(text) {
  if (!text) return '';
  
  // Escape HTML tags to prevent XSS
  let escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  
  // Convert Markdown Bold (**text** or __text__) to <strong>
  escaped = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Convert markdown lists
  escaped = escaped.replace(/^\s*-\s+(.*?)$/gm, '• $1');

  return escaped;
}

// Render History list in Sidebar
function renderHistory() {
  historyListContainer.innerHTML = '';

  if (state.historyList.length === 0) {
    historyListContainer.innerHTML = '<li class="empty-history">작성된 이력이 없습니다.</li>';
    return;
  }

  state.historyList.forEach(resume => {
    const li = document.createElement('li');
    li.className = `history-item ${resume.id === state.currentResumeId ? 'active' : ''}`;
    
    // Parse short date
    const dateObj = new Date(resume.createdAt);
    const shortDate = `${dateObj.getMonth() + 1}/${dateObj.getDate()} ${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')}`;

    li.innerHTML = `
      <div class="history-item-top">
        <span class="history-item-name">${resume.name}</span>
        <span class="history-item-date">${shortDate}</span>
      </div>
      <div class="history-item-detail">
        <span class="history-item-category">${resume.category}</span>
        <span>${resume.keywords.split(',')[0]} 외</span>
      </div>
      <button class="history-delete-btn" aria-label="이력 삭제">
        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
      </button>
    `;

    // Click handler to load history item
    li.addEventListener('click', (e) => {
      // Prevent load if delete button is clicked
      if (e.target.closest('.history-delete-btn')) return;
      
      state.currentResumeId = resume.id;
      localStorage.setItem('current_resume_id', resume.id);
      document.querySelectorAll('.history-item').forEach(item => item.classList.remove('active'));
      li.classList.add('active');
      displayResume(resume);

      // Close sidebar in mobile view
      if (window.innerWidth <= 768) {
        sidebar.classList.remove('open');
      }
    });

    // Delete handler
    const deleteBtn = li.querySelector('.history-delete-btn');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm('이 이력서를 기록에서 삭제하시겠습니까?')) {
        deleteHistoryItem(resume.id);
      }
    });

    historyListContainer.appendChild(li);
  });

  // Re-create lucide icons for newly added lists
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Delete history item
function deleteHistoryItem(id) {
  state.historyList = state.historyList.filter(item => item.id !== id);
  localStorage.setItem('resume_history', JSON.stringify(state.historyList));
  
  if (state.currentResumeId === id) {
    state.currentResumeId = null;
    localStorage.removeItem('current_resume_id');
    emptyState.classList.remove('hidden');
    resultContainer.classList.add('hidden');
  }
  
  renderHistory();
}

// Copy Resume to Clipboard
function copyResumeToClipboard() {
  if (!state.currentResumeId) return;
  const resume = state.historyList.find(item => item.id === state.currentResumeId);
  if (!resume) return;

  const textToCopy = `[입사지원서 - 아르바이트 지원]

1. 인적사항
- 성명: ${resume.name}
- 연령: ${resume.age}세
- 연락처: ${resume.phone}
- 이메일: ${resume.email}
- 희망 업종: ${resume.category}
- 강점 키워드: ${resume.keywords.split(',').join(', ')}

2. 경력사항
- ${resume.experience}

3. 자기소개서
${resume.introduction}

---
위 기재사항은 사실과 다름없음을 확인합니다.
지원자: ${resume.name}`;

  navigator.clipboard.writeText(textToCopy)
    .then(() => {
      const copyBtnText = copyBtn.querySelector('span');
      const origText = copyBtnText.innerText;
      copyBtnText.innerText = '복사 완료!';
      setTimeout(() => {
        copyBtnText.innerText = origText;
      }, 2000);
    })
    .catch(err => {
      alert('클립보드 복사 중 오류가 발생했습니다.');
      console.error(err);
    });
}

// Download PDF using html2pdf.js
function downloadResumePDF() {
  if (!state.currentResumeId) return;
  const resume = state.historyList.find(item => item.id === state.currentResumeId);
  if (!resume) return;

  const element = document.getElementById('document-page');
  const opt = {
    margin: [15, 15, 15, 15], // top, left, bottom, right in mm
    filename: `${resume.name}_이력서_${resume.category.replace(/[\s/]/g, '')}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { 
      scale: 2, 
      useCORS: true, 
      letterRendering: true,
      backgroundColor: '#ffffff'
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] } // Multi-page splitting rule
  };

  // Temporarily style container to ensure proper PDF rendering width
  html2pdf().set(opt).from(element).save();
}

// Export History to CSV (RFC 4180 Compliant Serializer)
function exportHistoryToCSV() {
  if (state.historyList.length === 0) {
    alert('내보낼 작성 이력이 존재하지 않습니다.');
    return;
  }

  const headers = ['id', 'createdAt', 'name', 'age', 'phone', 'email', 'category', 'keywords', 'experience', 'introduction', 'strengthSummary', 'careerSummary'];
  
  // Serialize fields escaping double quotes and wrapping in quotes
  const csvRows = [];
  csvRows.push(headers.join(','));

  state.historyList.forEach(item => {
    const values = headers.map(header => {
      const val = item[header] ? String(item[header]) : '';
      // Escape inner quotes and wrap in double quotes
      const escaped = val.replace(/"/g, '""');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(','));
  });

  const csvString = csvRows.join('\r\n');
  const blob = new Blob(['\ufeff' + csvString], { type: 'text/csv;charset=utf-8;' }); // Added UTF-8 BOM for Excel Korean support
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `알바로_이력서_작성이력_${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Robust CSV Parser (RFC 4180 Compliant State Machine)
function parseCSV(text) {
  let lines = [];
  let row = [""];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    let next = text[i+1];

    if (c === '"') {
      if (inQuotes && next === '"') {
        // Double double quotes inside quotes represents a single double quote character
        row[row.length - 1] += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes; // toggle quote state
      }
    } else if (c === ',' && !inQuotes) {
      row.push(''); // new cell
    } else if ((c === '\r' || c === '\n') && !inQuotes) {
      if (c === '\r' && next === '\n') { i++; } // skip CRLF
      lines.push(row);
      row = ['']; // reset row
    } else {
      row[row.length - 1] += c; // append character
    }
  }

  // push last row if not empty
  if (row.length > 1 || row[0] !== '') {
    lines.push(row);
  }

  return lines;
}

// Handle CSV File upload selection
function handleCsvFileSelect(e) {
  const file = e.target.files[0];
  if (file) {
    processCsvFile(file);
  }
}

// Handle CSV drag & drop drop
function handleCsvDrop(e) {
  e.preventDefault();
  csvDropzone.classList.remove('dragover');
  
  const file = e.dataTransfer.files[0];
  if (file) {
    if (file.name.endsWith('.csv')) {
      processCsvFile(file);
    } else {
      alert('CSV 파일(.csv)만 업로드할 수 있습니다.');
    }
  }
}

// Process and parse CSV File
function processCsvFile(file) {
  const reader = new FileReader();
  
  reader.onload = function(e) {
    try {
      const text = e.target.result;
      const parsedLines = parseCSV(text);

      if (parsedLines.length < 2) {
        throw new Error('CSV 파일이 비어있거나 올바르지 않은 양식입니다.');
      }

      const headers = parsedLines[0].map(h => h.trim());
      
      // Expected headers list
      const expectedHeaders = ['id', 'createdAt', 'name', 'age', 'phone', 'email', 'category', 'keywords', 'experience', 'introduction'];
      const missingHeaders = expectedHeaders.filter(h => !headers.includes(h));

      if (missingHeaders.length > 0) {
        throw new Error(`필수 CSV 헤더가 누락되었습니다: ${missingHeaders.join(', ')}`);
      }

      // Convert rows to objects
      const importedResumes = [];
      for (let i = 1; i < parsedLines.length; i++) {
        const row = parsedLines[i];
        if (row.length < headers.length) continue; // skip incomplete rows
        
        const resume = {};
        headers.forEach((header, index) => {
          resume[header] = row[index];
        });

        // Basic formatting verification
        if (resume.id && resume.name && resume.category && resume.introduction) {
          // Fallback for older CSV versions missing AI summaries
          resume.strengthSummary = resume.strengthSummary || resume.keywords.split(',').join(', ');
          resume.careerSummary = resume.careerSummary || resume.experience;
          importedResumes.push(resume);
        }
      }

      if (importedResumes.length === 0) {
        throw new Error('가져올 수 있는 유효한 이력서 데이터가 없습니다.');
      }

      // Merge imported data with state (Remove duplicates by ID)
      const existingIds = new Set(state.historyList.map(item => item.id));
      let addedCount = 0;

      importedResumes.forEach(imported => {
        if (!existingIds.has(imported.id)) {
          state.historyList.push(imported);
          addedCount++;
        }
      });

      if (addedCount === 0) {
        alert('이미 동기화된 데이터이거나 중복된 이력서입니다.');
        return;
      }

      // Sort by date/id descending (most recent first)
      state.historyList.sort((a, b) => {
        return (b.id - a.id) || new Date(b.createdAt) - new Date(a.createdAt);
      });

      // Update LocalStorage and Render
      localStorage.setItem('resume_history', JSON.stringify(state.historyList));
      renderHistory();
      
      alert(`CSV 동기화 완료! ${addedCount}개의 이력서 데이터가 추가되었습니다.`);

      // Automatically display the first imported item
      if (importedResumes.length > 0) {
        const firstItem = importedResumes[0];
        state.currentResumeId = firstItem.id;
        localStorage.setItem('current_resume_id', firstItem.id);
        displayResume(firstItem);
        renderHistory();
      }

    } catch (error) {
      alert(`CSV 파일 읽기 실패: ${error.message}`);
    }
  };

  reader.readAsText(file);
}

// Save Form Inputs to LocalStorage Draft
function saveFormDraft() {
  const selectedCategory = document.querySelector('input[name="category"]:checked')?.value || '편의점';
  const selectedKeywords = Array.from(document.querySelectorAll('input[name="keyword"]:checked')).map(cb => cb.value);

  const draft = {
    name: userNameInput.value,
    age: userAgeInput.value,
    phone: userPhoneInput.value,
    email: userEmailInput.value,
    category: selectedCategory,
    keywords: selectedKeywords,
    experience: userExperienceText.value
  };

  localStorage.setItem('resume_form_draft', JSON.stringify(draft));
}

// Restore Form Inputs from LocalStorage Draft
function restoreFormDraft() {
  const draftData = localStorage.getItem('resume_form_draft');
  if (!draftData) return;

  try {
    const draft = JSON.parse(draftData);
    
    userNameInput.value = draft.name || '';
    userAgeInput.value = draft.age || '';
    userPhoneInput.value = draft.phone || '';
    userEmailInput.value = draft.email || '';
    userExperienceText.value = draft.experience || '';

    // Restore category radio
    if (draft.category) {
      const radio = document.querySelector(`input[name="category"][value="${draft.category}"]`);
      if (radio) radio.checked = true;
    }

    // Restore keywords checkboxes
    if (draft.keywords && Array.isArray(draft.keywords)) {
      state.selectedKeywords = draft.keywords;
      keywordCheckboxes.forEach(cb => {
        cb.checked = draft.keywords.includes(cb.value);
      });
    }
  } catch (e) {
    console.error('Failed to restore form draft:', e);
  }
}
