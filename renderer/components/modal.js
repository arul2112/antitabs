class Modal {
    constructor() {
        this.createModalElements();
    }

    createModalElements() {
        // Create prompt modal
        const promptModal = document.createElement('div');
        promptModal.id = 'prompt-modal';
        promptModal.className = 'custom-modal hidden';
        promptModal.innerHTML = `
            <div class="custom-modal-overlay"></div>
            <div class="custom-modal-content">
                <h3 id="prompt-title">Enter value</h3>
                <input type="text" id="prompt-input" class="custom-modal-input" />
                <div class="custom-modal-buttons">
                    <button id="prompt-cancel" class="custom-modal-btn cancel">Cancel</button>
                    <button id="prompt-ok" class="custom-modal-btn ok">OK</button>
                </div>
            </div>
        `;
        document.body.appendChild(promptModal);

        // Create confirm modal
        const confirmModal = document.createElement('div');
        confirmModal.id = 'confirm-modal';
        confirmModal.className = 'custom-modal hidden';
        confirmModal.innerHTML = `
            <div class="custom-modal-overlay"></div>
            <div class="custom-modal-content">
                <h3 id="confirm-title">Confirm</h3>
                <p id="confirm-message">Are you sure?</p>
                <div class="custom-modal-buttons">
                    <button id="confirm-cancel" class="custom-modal-btn cancel">Cancel</button>
                    <button id="confirm-ok" class="custom-modal-btn ok">OK</button>
                </div>
            </div>
        `;
        document.body.appendChild(confirmModal);

        this.promptModal = promptModal;
        this.confirmModal = confirmModal;
    }

    prompt(title, defaultValue = '') {
        return new Promise((resolve) => {
            const modal = this.promptModal;
            const input = document.getElementById('prompt-input');
            const titleEl = document.getElementById('prompt-title');
            const okBtn = document.getElementById('prompt-ok');
            const cancelBtn = document.getElementById('prompt-cancel');

            titleEl.textContent = title;
            input.value = defaultValue;

            modal.classList.remove('hidden');

            // Focus and select input after animation
            setTimeout(() => {
                input.focus();
                input.select();
            }, 50);

            const cleanup = () => {
                modal.classList.add('hidden');
                okBtn.removeEventListener('click', handleOk);
                cancelBtn.removeEventListener('click', handleCancel);
                input.removeEventListener('keydown', handleKeydown);
            };

            const handleOk = () => {
                const value = input.value;
                cleanup();
                resolve(value);
            };

            const handleCancel = () => {
                cleanup();
                resolve(null);
            };

            const handleKeydown = (e) => {
                if (e.key === 'Enter') {
                    handleOk();
                } else if (e.key === 'Escape') {
                    handleCancel();
                }
            };

            okBtn.addEventListener('click', handleOk);
            cancelBtn.addEventListener('click', handleCancel);
            input.addEventListener('keydown', handleKeydown);
        });
    }

    confirm(title, message) {
        return new Promise((resolve) => {
            const modal = this.confirmModal;
            const titleEl = document.getElementById('confirm-title');
            const messageEl = document.getElementById('confirm-message');
            const okBtn = document.getElementById('confirm-ok');
            const cancelBtn = document.getElementById('confirm-cancel');

            titleEl.textContent = title;
            messageEl.textContent = message;

            modal.classList.remove('hidden');

            const cleanup = () => {
                modal.classList.add('hidden');
                okBtn.removeEventListener('click', handleOk);
                cancelBtn.removeEventListener('click', handleCancel);
            };

            const handleOk = () => {
                cleanup();
                resolve(true);
            };

            const handleCancel = () => {
                cleanup();
                resolve(false);
            };

            okBtn.addEventListener('click', handleOk);
            cancelBtn.addEventListener('click', handleCancel);
        });
    }
}

// Global instance
window.customModal = new Modal();
