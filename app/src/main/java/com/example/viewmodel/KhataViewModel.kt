package com.example.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.AppDatabase
import com.example.data.KhataRepository
import com.example.i18n.detectDefaultLang
import com.example.i18n.t
import com.example.model.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

enum class AppTab {
    DASHBOARD,
    PROFILE,
    CASHBOOK,
    WASOOLI,
    BC_LIST,
    MEMBERS,
    DRAW,
    HISTORY,
}

sealed interface UiOverlay {
    data object None : UiOverlay
    data class CustomerDetail(val customerId: String) : UiOverlay
    data class BcDetail(val bcId: String) : UiOverlay
    data object VisitingCards : UiOverlay
    data object Privacy : UiOverlay
    data object Terms : UiOverlay
}

data class KhataUiState(
    val isReady: Boolean = false,
    val appState: AppState = AppState(),
    val activeTab: AppTab = AppTab.DASHBOARD,
    val overlay: UiOverlay = UiOverlay.None,
    val bcTabId: String? = null,
    val unlocked: Boolean = false,
    val hubOpen: Boolean = false,
    val toast: String? = null,
) {
    val lang: String
        get() = appState.settings.lang ?: detectDefaultLang()

    val activeBcForTabs: Committee?
        get() {
            val list = appState.committees
            return list.firstOrNull { it.id == bcTabId } ?: list.firstOrNull()
        }
}

class KhataViewModel @JvmOverloads constructor(
    application: Application,
    private val repository: KhataRepository = KhataRepository(AppDatabase.getInstance(application).khataDao()),
) : AndroidViewModel(application) {

    private val _activeTab = MutableStateFlow(AppTab.DASHBOARD)
    private val _overlay = MutableStateFlow<UiOverlay>(UiOverlay.None)
    private val _bcTabId = MutableStateFlow<String?>(null)
    private val _unlocked = MutableStateFlow(false)
    private val _hubOpen = MutableStateFlow(false)
    private val _toast = MutableStateFlow<String?>(null)
    private val _isReady = MutableStateFlow(false)

    init {
        viewModelScope.launch {
            repository.ensureInitialized()
            _isReady.value = true
        }
    }

    val uiState: StateFlow<KhataUiState> = combine(
        _isReady,
        repository.appState,
        _activeTab,
        _overlay,
        _bcTabId,
        _unlocked,
        _hubOpen,
        _toast,
    ) { arr ->
        @Suppress("UNCHECKED_CAST")
        KhataUiState(
            isReady = arr[0] as Boolean,
            appState = arr[1] as AppState,
            activeTab = arr[2] as AppTab,
            overlay = arr[3] as UiOverlay,
            bcTabId = arr[4] as String?,
            unlocked = arr[5] as Boolean,
            hubOpen = arr[6] as Boolean,
            toast = arr[7] as String?,
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = KhataUiState(),
    )

    fun showToast(msg: String) {
        _toast.value = msg
        viewModelScope.launch {
            delay(2600)
            if (_toast.value == msg) _toast.value = null
        }
    }

    fun dismissToast() {
        _toast.value = null
    }

    fun goTab(tab: AppTab) {
        _hubOpen.value = false
        _overlay.value = UiOverlay.None
        _activeTab.value = tab
    }

    fun openCustomer(id: String) {
        _hubOpen.value = false
        _overlay.value = UiOverlay.CustomerDetail(id)
    }

    fun openBcDetail(id: String) {
        _hubOpen.value = false
        _overlay.value = UiOverlay.BcDetail(id)
    }

    fun openVisitingCards() {
        _hubOpen.value = false
        _overlay.value = UiOverlay.VisitingCards
    }

    fun openPrivacy() {
        _hubOpen.value = false
        _overlay.value = UiOverlay.Privacy
    }

    fun openTerms() {
        _hubOpen.value = false
        _overlay.value = UiOverlay.Terms
    }

    fun closeOverlay() {
        _overlay.value = UiOverlay.None
    }

    fun setHubOpen(open: Boolean) {
        _hubOpen.value = open
    }

    fun pickBcForTab(id: String) {
        _bcTabId.value = id
    }

    fun setLang(lang: String) {
        viewModelScope.launch { repository.setLang(lang) }
    }

    fun setCurrency(currency: String) {
        viewModelScope.launch { repository.setCurrency(currency) }
    }

    fun finishWelcomeLocal(name: String, shop: String) {
        viewModelScope.launch { repository.finishWelcomeLocal(name, shop) }
    }

    fun tryUnlock(pin: String): String {
        val hash = uiState.value.appState.settings.pinHash
        return if (pinMatches(pin, hash)) {
            _unlocked.value = true
            ""
        } else {
            t(uiState.value.lang, "pinWrong")
        }
    }

    fun setPin(pin: String) {
        viewModelScope.launch {
            repository.setPin(pin)
            _unlocked.value = true
            showToast(t(uiState.value.lang, "pinSet"))
        }
    }

    fun removePin() {
        viewModelScope.launch {
            repository.removePin()
            showToast(t(uiState.value.lang, "pinRemoved"))
        }
    }

    fun setAvatarUri(uri: String) {
        viewModelScope.launch {
            repository.setAvatarUri(uri)
            showToast(t(uiState.value.lang, "photoUpdated"))
        }
    }

    fun saveProfile(
        userName: String? = null,
        businessName: String? = null,
        owner: String? = null,
        phone: String? = null,
        address: String? = null,
        type: String? = null,
    ) {
        viewModelScope.launch {
            repository.saveProfile(userName, businessName, owner, phone, address, type)
            showToast(t(uiState.value.lang, "profileSaved"))
        }
    }

    fun switchBusiness(id: String) {
        viewModelScope.launch {
            repository.switchBusiness(id)
            _overlay.value = UiOverlay.None
            _bcTabId.value = null
        }
    }

    fun createBusiness(name: String) {
        viewModelScope.launch {
            repository.createBusiness(name)
            _overlay.value = UiOverlay.None
            _bcTabId.value = null
            showToast(t(uiState.value.lang, "profileSaved"))
        }
    }

    fun addCustomer(name: String, phone: String) {
        viewModelScope.launch {
            repository.addCustomer(name, phone)
            showToast(t(uiState.value.lang, "customerAdded"))
        }
    }

    fun addLedgerEntry(customerId: String, draft: EntryDraft) {
        viewModelScope.launch {
            repository.addLedgerEntry(customerId, draft)
            showToast(t(uiState.value.lang, "entrySaved"))
        }
    }

    fun softDeleteEntry(entryId: String) {
        viewModelScope.launch {
            repository.softDeleteEntry(entryId)
            showToast(t(uiState.value.lang, "entryDeleted"))
        }
    }

    fun softDeleteCustomer(customerId: String) {
        viewModelScope.launch {
            repository.softDeleteCustomer(customerId)
            _overlay.value = UiOverlay.None
            showToast(t(uiState.value.lang, "customerDeleted"))
        }
    }

    fun addCashbookEntry(date: String, type: String, category: String, amount: Long, note: String) {
        viewModelScope.launch {
            repository.addCashbookEntry(date, type, category, amount, note)
            showToast(t(uiState.value.lang, "cashSaved"))
        }
    }

    fun softDeleteCashbook(id: String) {
        viewModelScope.launch {
            repository.softDeleteCashbook(id)
            showToast(t(uiState.value.lang, "cashDeleted"))
        }
    }

    fun restoreDeleted(deletedId: String) {
        viewModelScope.launch {
            if (repository.restoreDeleted(deletedId)) {
                showToast(t(uiState.value.lang, "restored"))
            }
        }
    }

    fun purgeDeleted(deletedId: String) {
        viewModelScope.launch {
            repository.purgeDeleted(deletedId)
            showToast(t(uiState.value.lang, "deletedForever"))
        }
    }

    fun createCommittee(name: String, monthlyAmount: Long, targetMembers: Int, startMonth: String) {
        viewModelScope.launch {
            repository.createCommittee(name, monthlyAmount, targetMembers, startMonth)
            showToast(t(uiState.value.lang, "bcCreated"))
        }
    }

    fun updateCommittee(committeeId: String, transform: (Committee) -> Committee) {
        viewModelScope.launch {
            repository.updateCommittee(committeeId, transform)
        }
    }

    fun buildExportJson(): String = repository.buildExportJson(uiState.value.appState)

    fun importBackupJson(raw: String) {
        viewModelScope.launch {
            val ok = repository.importBackupJson(raw)
            if (ok) {
                _overlay.value = UiOverlay.None
                _activeTab.value = AppTab.DASHBOARD
                showToast(t(uiState.value.lang, "importDone"))
            } else {
                showToast(t(uiState.value.lang, "importFailed"))
            }
        }
    }

    fun clearAllData() {
        viewModelScope.launch {
            repository.clearAllData()
            _unlocked.value = false
            _overlay.value = UiOverlay.None
            _activeTab.value = AppTab.DASHBOARD
            showToast(t(uiState.value.lang, "dataWiped"))
        }
    }

    fun refreshToast() {
        showToast(t(uiState.value.lang, "refreshed"))
    }
}
