(function () {
    const DB_NAME = 'StudyBuddyResourcesDB';
    const STORE_NAME = 'resources';
    const DB_VERSION = 1;

    const CATEGORY_CONFIG = {
        documents: {
            accept: '.pdf,.doc,.docx,.ppt,.pptx,.txt',
            iconClass: 'fa-solid fa-file-lines',
            color: '#60a5fa'
        },
        code: {
            accept: '.py,.js,.html,.css,.java,.cpp,.c,.ipynb,.json,.ts',
            iconClass: 'fa-solid fa-code',
            color: '#f59e0b'
        },
        videos: {
            accept: '.mp4,.avi,.mkv,.mov,.wmv,.webm',
            iconClass: 'fa-solid fa-video',
            color: '#f87171'
        }
    };

    function openDb() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                }
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async function putResource(resource) {
        const db = await openDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(resource);
            tx.oncomplete = () => resolve(resource);
            tx.onerror = () => reject(tx.error);
        });
    }

    async function getResource(id) {
        const db = await openDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const request = tx.objectStore(STORE_NAME).get(id);
            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => reject(request.error);
        });
    }

    async function getAllResources() {
        const db = await openDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const request = tx.objectStore(STORE_NAME).getAll();
            request.onsuccess = () => resolve((request.result || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
            request.onerror = () => reject(request.error);
        });
    }

    function inferCategory(fileName) {
        const ext = '.' + fileName.split('.').pop().toLowerCase();
        if (CATEGORY_CONFIG.documents.accept.includes(ext)) return 'documents';
        if (CATEGORY_CONFIG.code.accept.includes(ext)) return 'code';
        if (CATEGORY_CONFIG.videos.accept.includes(ext)) return 'videos';
        return 'documents';
    }

    function formatFileSize(bytes) {
        if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes || 0} B`;
        const units = ['KB', 'MB', 'GB'];
        let value = bytes / 1024;
        let unitIndex = 0;
        while (value >= 1024 && unitIndex < units.length - 1) {
            value /= 1024;
            unitIndex += 1;
        }
        return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`;
    }

    function getResourceFileName(resource) {
        return resource.originalName || resource.title || 'resource';
    }

    function getStaticFileName(resourceElement) {
        return resourceElement?.dataset.file || resourceElement?.querySelector('.file-name')?.textContent?.trim() || 'resource.txt';
    }

    function downloadBlob(blob, fileName) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    async function downloadStoredResource(resourceId) {
        const resource = await getResource(resourceId);
        if (!resource || !resource.fileBlob) {
            throw new Error('Resource file is unavailable.');
        }
        downloadBlob(resource.fileBlob, getResourceFileName(resource));
    }

    function downloadStaticPlaceholder(fileName) {
        const blob = new Blob(
            [`StudyBuddy sample resource placeholder for ${fileName}\r\n\r\nThis demo file was not uploaded through the app, so only a placeholder download is available.`],
            { type: 'text/plain;charset=utf-8' }
        );
        const safeName = fileName.includes('.') ? fileName.replace(/\.[^.]+$/, '.txt') : `${fileName}.txt`;
        downloadBlob(blob, safeName);
    }

    function maybeNotify(message, type) {
        if (typeof window.showNotification === 'function') {
            window.showNotification(message, type);
        }
    }

    function buildDashboardResourceItem(resource) {
        const li = document.createElement('li');
        li.className = 'resource-item uploaded-resource';
        li.dataset.resourceId = resource.id;
        li.innerHTML = `
            <div class="file-icon-wrapper">
                <i class="${CATEGORY_CONFIG[resource.category]?.iconClass || 'fa-solid fa-file'}" style="color: ${CATEGORY_CONFIG[resource.category]?.color || '#60a5fa'};"></i>
            </div>
            <div class="file-info">
                <span class="file-name">${resource.title}</span>
                <span class="file-details">${formatFileSize(resource.size)} • Uploaded just now</span>
            </div>
            <div class="resource-actions">
                <div class="progress-circle" style="--progress: 100;">
                    <span>✓</span>
                </div>
                <button class="resource-btn download-btn" title="Download ${resource.title}">
                    <i class="fa-solid fa-download"></i>
                </button>
            </div>
        `;
        return li;
    }

    function buildLibraryResourceItem(resource) {
        const wrapper = document.createElement('div');
        wrapper.className = 'resource-item uploaded-resource';
        wrapper.dataset.resourceId = resource.id;
        wrapper.dataset.file = getResourceFileName(resource);
        wrapper.innerHTML = `
            <i class="${CATEGORY_CONFIG[resource.category]?.iconClass || 'fa-solid fa-file'}" style="color: ${CATEGORY_CONFIG[resource.category]?.color || '#60a5fa'};"></i>
            <div class="file-info">
                <span class="file-name">${resource.title}</span>
                <span class="file-details">${formatFileSize(resource.size)} • Uploaded from device</span>
            </div>
            <div class="resource-actions">
                <button class="btn-download" title="Download ${resource.title}">
                    <i class="fa-solid fa-download"></i>
                    <span class="download-text">Download</span>
                </button>
            </div>
        `;
        return wrapper;
    }

    async function renderDashboardResources() {
        const resourceList = document.querySelector('.resources-card .resource-list');
        if (!resourceList) return;

        resourceList.querySelectorAll('.uploaded-resource').forEach((node) => node.remove());
        const resources = await getAllResources();
        resources.slice(0, 5).reverse().forEach((resource) => {
            resourceList.prepend(buildDashboardResourceItem(resource));
        });
    }

    async function renderLibraryResources() {
        const resourcesGrid = document.querySelector('.resources-grid');
        if (!resourcesGrid) return;

        document.querySelectorAll('.uploaded-resource').forEach((node) => node.remove());
        const resources = await getAllResources();
        const categoryLists = {
            documents: document.querySelector('.resource-category:nth-of-type(1) .resource-list'),
            code: document.querySelector('.resource-category:nth-of-type(2) .resource-list'),
            videos: document.querySelector('.resource-category:nth-of-type(3) .resource-list')
        };

        resources.reverse().forEach((resource) => {
            const targetList = categoryLists[resource.category] || categoryLists.documents;
            targetList?.prepend(buildLibraryResourceItem(resource));
        });
    }

    function wireDownloadButtons() {
        document.addEventListener('click', async (event) => {
            const downloadBtn = event.target.closest('.download-btn, .btn-download');
            if (!downloadBtn) return;

            event.preventDefault();
            event.stopPropagation();

            const resourceElement = downloadBtn.closest('[data-resource-id], .resource-item');
            const resourceId = resourceElement?.dataset.resourceId;

            try {
                if (resourceId) {
                    await downloadStoredResource(resourceId);
                    maybeNotify('Download started', 'success');
                } else {
                    downloadStaticPlaceholder(getStaticFileName(resourceElement));
                    maybeNotify('Sample file downloaded as placeholder text', 'info');
                }
            } catch (error) {
                console.error(error);
                maybeNotify('Unable to download file', 'error');
            }
        }, true);
    }

    function setupDashboardUpload() {
        const addResourceBtn = document.getElementById('addResourceBtn');
        if (!addResourceBtn) return;

        addResourceBtn.addEventListener('click', async (event) => {
            event.preventDefault();

            const input = document.createElement('input');
            input.type = 'file';
            input.onchange = async () => {
                const file = input.files?.[0];
                if (!file) return;

                const category = inferCategory(file.name);
                const resource = {
                    id: `resource_${Date.now()}`,
                    title: file.name,
                    originalName: file.name,
                    description: '',
                    tags: '',
                    size: file.size,
                    category,
                    fileBlob: file,
                    createdAt: new Date().toISOString()
                };

                try {
                    await putResource(resource);
                    await renderDashboardResources();
                    maybeNotify(`Uploaded ${file.name}`, 'success');
                } catch (error) {
                    console.error(error);
                    maybeNotify('Upload failed', 'error');
                }
            };
            input.click();
        });
    }

    function setupResourcesPageUpload() {
        const uploadModal = document.getElementById('uploadModal');
        const uploadBtn = document.getElementById('uploadBtn');
        if (!uploadModal || !uploadBtn) return;

        const closeUploadModal = document.getElementById('closeUploadModal');
        const step1 = document.getElementById('step1');
        const step2 = document.getElementById('step2');
        const fileInput = document.getElementById('fileInput');
        const browseBtn = document.getElementById('browseBtn');
        const fileUploadArea = document.getElementById('fileUploadArea');
        const fileDetails = document.getElementById('fileDetails');
        const fileNameEl = document.getElementById('fileName');
        const fileSizeEl = document.getElementById('fileSize');
        const fileTitle = document.getElementById('fileTitle');
        const fileDescription = document.getElementById('fileDescription');
        const fileTags = document.getElementById('fileTags');
        const uploadFileBtn = document.getElementById('uploadFileBtn');
        const backBtn = document.getElementById('backBtn');
        const removeFileBtn = document.getElementById('removeFile');
        const selectedCategoryName = document.getElementById('selectedCategoryName');
        const selectedCategoryIcon = document.getElementById('selectedCategoryIcon');

        let selectedCategory = null;
        let selectedFile = null;

        function resetModal() {
            selectedCategory = null;
            selectedFile = null;
            step1.style.display = 'block';
            step2.style.display = 'none';
            fileInput.value = '';
            fileDetails.style.display = 'none';
            uploadFileBtn.disabled = true;
            fileTitle.value = '';
            fileDescription.value = '';
            fileTags.value = '';
            document.querySelectorAll('.category-option').forEach((option) => option.classList.remove('selected'));
        }

        function openModal() {
            uploadModal.style.display = 'flex';
            resetModal();
        }

        function closeModal() {
            uploadModal.style.display = 'none';
        }

        function updateSelectedFile(file) {
            selectedFile = file;
            if (!file) {
                fileDetails.style.display = 'none';
                uploadFileBtn.disabled = true;
                return;
            }

            fileDetails.style.display = 'block';
            fileNameEl.textContent = file.name;
            fileSizeEl.textContent = formatFileSize(file.size);
            fileTitle.value = file.name;
            uploadFileBtn.disabled = false;
        }

        uploadBtn.addEventListener('click', (event) => {
            event.preventDefault();
            openModal();
        });

        closeUploadModal?.addEventListener('click', closeModal);
        uploadModal.addEventListener('click', (event) => {
            if (event.target === uploadModal) closeModal();
        });

        document.querySelectorAll('.category-option').forEach((option) => {
            option.addEventListener('click', () => {
                selectedCategory = option.dataset.category;
                document.querySelectorAll('.category-option').forEach((node) => node.classList.remove('selected'));
                option.classList.add('selected');
                step1.style.display = 'none';
                step2.style.display = 'block';
                fileInput.accept = CATEGORY_CONFIG[selectedCategory].accept;
                selectedCategoryName.textContent = option.querySelector('h4')?.textContent || selectedCategory;
                selectedCategoryIcon.className = CATEGORY_CONFIG[selectedCategory].iconClass;
            });
        });

        browseBtn?.addEventListener('click', (event) => {
            event.preventDefault();
            fileInput.click();
        });

        fileInput?.addEventListener('change', () => updateSelectedFile(fileInput.files?.[0] || null));
        removeFileBtn?.addEventListener('click', () => updateSelectedFile(null));
        backBtn?.addEventListener('click', () => {
            step2.style.display = 'none';
            step1.style.display = 'block';
            updateSelectedFile(null);
        });

        fileUploadArea?.addEventListener('dragover', (event) => {
            event.preventDefault();
            fileUploadArea.classList.add('drag-over');
        });
        fileUploadArea?.addEventListener('dragleave', () => fileUploadArea.classList.remove('drag-over'));
        fileUploadArea?.addEventListener('drop', (event) => {
            event.preventDefault();
            fileUploadArea.classList.remove('drag-over');
            const file = event.dataTransfer?.files?.[0];
            if (file) updateSelectedFile(file);
        });

        uploadFileBtn?.addEventListener('click', async () => {
            if (!selectedFile || !selectedCategory) return;

            const resource = {
                id: `resource_${Date.now()}`,
                title: fileTitle.value.trim() || selectedFile.name,
                originalName: selectedFile.name,
                description: fileDescription.value.trim(),
                tags: fileTags.value.trim(),
                size: selectedFile.size,
                category: selectedCategory,
                fileBlob: selectedFile,
                createdAt: new Date().toISOString()
            };

            try {
                await putResource(resource);
                await renderLibraryResources();
                maybeNotify(`Uploaded ${resource.title}`, 'success');
                closeModal();
            } catch (error) {
                console.error(error);
                maybeNotify('Upload failed', 'error');
            }
        });

        window.testUploadModal = openModal;
    }

    function preventFakeDashboardDownloads() {
        const resourceList = document.querySelector('.resources-card .resource-list');
        if (!resourceList) return;

        resourceList.addEventListener('click', (event) => {
            if (event.target.closest('.download-btn, .share-btn, .resource-btn')) {
                event.stopPropagation();
            }
        }, true);
    }

    async function init() {
        wireDownloadButtons();
        setupDashboardUpload();
        setupResourcesPageUpload();
        preventFakeDashboardDownloads();
        await Promise.all([renderDashboardResources(), renderLibraryResources()]);
    }

    document.addEventListener('DOMContentLoaded', () => {
        init().catch((error) => {
            console.error('Resource manager initialization failed:', error);
        });
    });

    window.StudyBuddyResources = {
        putResource,
        getResource,
        getAllResources,
        renderDashboardResources,
        renderLibraryResources
    };
})();
