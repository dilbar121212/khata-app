package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.ui.components.*
import com.example.ui.screens.*
import com.example.ui.theme.HisabKhataTheme
import com.example.ui.theme.IndigoPrimary
import com.example.ui.theme.SoftCanvas
import com.example.viewmodel.AppTab
import com.example.viewmodel.KhataViewModel
import com.example.viewmodel.UiOverlay

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val vm: KhataViewModel = viewModel()
            val ui by vm.uiState.collectAsStateWithLifecycle()
            val layoutDir = if (ui.lang == "ur") LayoutDirection.Rtl else LayoutDirection.Ltr

            CompositionLocalProvider(LocalLayoutDirection provides layoutDir) {
                HisabKhataTheme(isUrdu = ui.lang == "ur") {
                    HisabKhataRoot(ui = ui, vm = vm)
                }
            }
        }
    }
}

@Composable
private fun HisabKhataRoot(
    ui: com.example.viewmodel.KhataUiState,
    vm: KhataViewModel,
) {
    val state = ui.appState
    val lang = ui.lang
    var showNewBusinessModal by remember { mutableStateOf(false) }

    if (!ui.isReady) {
        Box(
            modifier = Modifier.fillMaxSize().background(SoftCanvas),
            contentAlignment = Alignment.Center,
        ) {
            CircularProgressIndicator(color = IndigoPrimary)
        }
        return
    }

    // Legal overlays can be opened from WelcomeScreen or ProfileScreen
    if (!state.settings.welcomed) {
        when (ui.overlay) {
            UiOverlay.Privacy -> {
                Box(modifier = Modifier.fillMaxSize().background(SoftCanvas).statusBarsPadding().navigationBarsPadding()) {
                    PrivacyPolicyScreen(lang = lang, onBack = { vm.closeOverlay() })
                }
            }
            UiOverlay.Terms -> {
                Box(modifier = Modifier.fillMaxSize().background(SoftCanvas).statusBarsPadding().navigationBarsPadding()) {
                    TermsOfServiceScreen(lang = lang, onBack = { vm.closeOverlay() })
                }
            }
            else -> {
                WelcomeScreen(
                    lang = lang,
                    onSelectLang = { vm.setLang(it) },
                    onFinishWelcome = { name, shop -> vm.finishWelcomeLocal(name, shop) },
                    onOpenPrivacy = { vm.openPrivacy() },
                    onOpenTerms = { vm.openTerms() },
                )
            }
        }
        return
    }

    if (state.settings.pinEnabled && !ui.unlocked) {
        PinLockScreen(
            lang = lang,
            onSelectLang = { vm.setLang(it) },
            onUnlockAttempt = { pin -> vm.tryUnlock(pin) },
            onWipeAllData = { vm.clearAllData() },
        )
        return
    }

    // Close hub or navigate back to Dashboard when on secondary tabs
    BackHandler(enabled = ui.hubOpen) {
        vm.setHubOpen(false)
    }
    BackHandler(enabled = !ui.hubOpen && ui.overlay == UiOverlay.None && ui.activeTab != AppTab.DASHBOARD) {
        vm.goTab(AppTab.DASHBOARD)
    }

    Box(modifier = Modifier.fillMaxSize().background(SoftCanvas)) {
        Scaffold(
            containerColor = SoftCanvas,
            contentWindowInsets = WindowInsets(0, 0, 0, 0),
            topBar = {
                KhataTopBar(
                    lang = lang,
                    state = state,
                    onSwitchBusiness = { vm.switchBusiness(it) },
                    onNewBusiness = { showNewBusinessModal = true },
                    onSelectLang = { vm.setLang(it) },
                    onRefresh = { vm.refreshToast() },
                )
            },
        ) { innerPadding ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding),
                contentAlignment = Alignment.TopCenter,
            ) {
                when (val ov = ui.overlay) {
                    is UiOverlay.CustomerDetail -> CustomerLedgerScreen(
                        lang = lang,
                        state = state,
                        customerId = ov.customerId,
                        onBack = { vm.closeOverlay() },
                        onAddEntry = { cid, draft -> vm.addLedgerEntry(cid, draft) },
                        onDeleteEntry = { eid -> vm.softDeleteEntry(eid) },
                        onDeleteCustomer = { cid -> vm.softDeleteCustomer(cid) },
                    )
                    is UiOverlay.BcDetail -> BcDetailScreen(
                        lang = lang,
                        state = state,
                        bcId = ov.bcId,
                        onBack = { vm.closeOverlay() },
                        onUpdateCommittee = { bcId, transform -> vm.updateCommittee(bcId, transform) },
                        onShowToast = { vm.showToast(it) },
                    )
                    UiOverlay.VisitingCards -> VisitingCardsScreen(
                        lang = lang,
                        state = state,
                        onBack = { vm.closeOverlay() },
                        onShowToast = { vm.showToast(it) },
                    )
                    UiOverlay.Privacy -> PrivacyPolicyScreen(
                        lang = lang,
                        onBack = { vm.closeOverlay() },
                    )
                    UiOverlay.Terms -> TermsOfServiceScreen(
                        lang = lang,
                        onBack = { vm.closeOverlay() },
                    )
                    UiOverlay.None -> {
                        when (ui.activeTab) {
                            AppTab.DASHBOARD -> DashboardScreen(
                                lang = lang,
                                state = state,
                                onOpenCustomer = { vm.openCustomer(it) },
                                onAddCustomer = { name, phone -> vm.addCustomer(name, phone) },
                                onOpenBcList = { vm.goTab(AppTab.BC_LIST) },
                                onOpenBcDetail = { vm.openBcDetail(it) },
                            )
                            AppTab.PROFILE -> ProfileScreen(
                                lang = lang,
                                state = state,
                                onSelectLang = { vm.setLang(it) },
                                onSelectCurrency = { vm.setCurrency(it) },
                                onSetPin = { vm.setPin(it) },
                                onRemovePin = { vm.removePin() },
                                onSetAvatarUri = { vm.setAvatarUri(it) },
                                onSaveProfile = { uName, bName, owner, phone, address, type ->
                                    vm.saveProfile(uName, bName, owner, phone, address, type)
                                },
                                onRestoreDeleted = { vm.restoreDeleted(it) },
                                onPurgeDeleted = { vm.purgeDeleted(it) },
                                onBuildExportJson = { vm.buildExportJson() },
                                onImportBackupJson = { vm.importBackupJson(it) },
                                onClearAllData = { vm.clearAllData() },
                                onNavigateTab = { vm.goTab(it) },
                                onOpenVisitingCards = { vm.openVisitingCards() },
                                onOpenPrivacy = { vm.openPrivacy() },
                                onOpenTerms = { vm.openTerms() },
                                onShowToast = { vm.showToast(it) },
                            )
                            AppTab.CASHBOOK -> CashbookScreen(
                                lang = lang,
                                state = state,
                                onBack = { vm.goTab(AppTab.DASHBOARD) },
                                onAddCashEntry = { date, type, cat, amt, note ->
                                    vm.addCashbookEntry(date, type, cat, amt, note)
                                },
                                onDeleteCashEntry = { vm.softDeleteCashbook(it) },
                            )
                            AppTab.WASOOLI -> WasooliScreen(
                                lang = lang,
                                state = state,
                                onBack = { vm.goTab(AppTab.DASHBOARD) },
                                onOpenCustomer = { vm.openCustomer(it) },
                            )
                            AppTab.BC_LIST -> BcListScreen(
                                lang = lang,
                                state = state,
                                onBack = { vm.goTab(AppTab.DASHBOARD) },
                                onCreateCommittee = { name, amt, members, startMonth ->
                                    vm.createCommittee(name, amt, members, startMonth)
                                },
                                onOpenBcDetail = { vm.openBcDetail(it) },
                            )
                            AppTab.MEMBERS -> MembersTabScreen(
                                lang = lang,
                                state = state,
                                bc = ui.activeBcForTabs,
                                onBack = { vm.goTab(AppTab.DASHBOARD) },
                                onPickBc = { vm.pickBcForTab(it) },
                                onOpenBcDetail = { vm.openBcDetail(it) },
                                onManageBc = { vm.goTab(AppTab.BC_LIST) },
                                onUpdateCommittee = { bcId, transform -> vm.updateCommittee(bcId, transform) },
                                onShowToast = { vm.showToast(it) },
                            )
                            AppTab.DRAW -> DrawTabScreen(
                                lang = lang,
                                state = state,
                                bc = ui.activeBcForTabs,
                                onBack = { vm.goTab(AppTab.DASHBOARD) },
                                onPickBc = { vm.pickBcForTab(it) },
                                onOpenBcDetail = { vm.openBcDetail(it) },
                                onManageBc = { vm.goTab(AppTab.BC_LIST) },
                                onUpdateCommittee = { bcId, transform -> vm.updateCommittee(bcId, transform) },
                                onShowToast = { vm.showToast(it) },
                            )
                            AppTab.HISTORY -> HistoryTabScreen(
                                lang = lang,
                                state = state,
                                bc = ui.activeBcForTabs,
                                onBack = { vm.goTab(AppTab.DASHBOARD) },
                                onPickBc = { vm.pickBcForTab(it) },
                                onOpenBcDetail = { vm.openBcDetail(it) },
                                onManageBc = { vm.goTab(AppTab.BC_LIST) },
                            )
                        }
                    }
                }
            }
        }

        // Persistent Floating Bottom Pill Nav + Hub FAB (shown on main tabs when no overlay is open)
        if (ui.overlay == UiOverlay.None) {
            FloatingBottomNav(
                lang = lang,
                activeTab = ui.activeTab,
                hubOpen = ui.hubOpen,
                onToggleHub = { vm.setHubOpen(!ui.hubOpen) },
                onSelectTab = { vm.goTab(it) },
                modifier = Modifier.align(Alignment.BottomCenter),
            )
        }

        if (ui.hubOpen) {
            HubBottomSheet(
                lang = lang,
                onDismiss = { vm.setHubOpen(false) },
                onSelectTab = { vm.goTab(it) },
            )
        }

        if (showNewBusinessModal) {
            NewBusinessModal(
                lang = lang,
                onDismiss = { showNewBusinessModal = false },
                onCreate = { name ->
                    vm.createBusiness(name)
                    showNewBusinessModal = false
                },
            )
        }

        ToastBanner(
            message = ui.toast,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .navigationBarsPadding()
                .padding(bottom = 148.dp),
        )
    }
}
