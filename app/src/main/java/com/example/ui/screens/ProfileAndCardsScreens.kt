package com.example.ui.screens

import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import coil.compose.AsyncImage
import com.example.i18n.bizNameFor
import com.example.i18n.t
import com.example.i18n.userNameFor
import com.example.model.*
import com.example.ui.components.BackHeaderButton
import com.example.ui.components.ConfirmActionDialog
import com.example.ui.components.LanguageTogglePill
import com.example.ui.components.SectionHeading
import com.example.ui.theme.*
import com.example.util.*
import com.example.viewmodel.AppTab
import java.io.File

@Composable
fun ProfileScreen(
    lang: String,
    state: AppState,
    onSelectLang: (String) -> Unit,
    onSelectCurrency: (String) -> Unit,
    onSetPin: (String) -> Unit,
    onRemovePin: () -> Unit,
    onSetAvatarUri: (String) -> Unit,
    onSaveProfile: (
        userName: String?,
        businessName: String?,
        owner: String?,
        phone: String?,
        address: String?,
        type: String?,
    ) -> Unit,
    onRestoreDeleted: (String) -> Unit,
    onPurgeDeleted: (String) -> Unit,
    onBuildExportJson: () -> String,
    onImportBackupJson: (String) -> Unit,
    onClearAllData: () -> Unit,
    onNavigateTab: (AppTab) -> Unit,
    onOpenVisitingCards: () -> Unit,
    onOpenPrivacy: () -> Unit,
    onOpenTerms: () -> Unit,
    onShowToast: (String) -> Unit,
) {
    val context = LocalContext.current
    val cur = state.settings.currency
    val biz = activeBusiness(state)

    var showEditModal by remember { mutableStateOf(false) }
    var openBizInfo by remember { mutableStateOf(false) }
    var openAppSettings by remember { mutableStateOf(false) }
    var openDeleted by remember { mutableStateOf(false) }
    var openBackup by remember { mutableStateOf(false) }
    var confirmClear by remember { mutableStateOf(false) }
    var pendingImportText by remember { mutableStateOf<String?>(null) }

    // Business Info draft fields
    var bName by remember(biz) { mutableStateOf(biz?.name.orEmpty()) }
    var bOwner by remember(biz) { mutableStateOf(biz?.owner.orEmpty()) }
    var bPhone by remember(biz) { mutableStateOf(biz?.phone.orEmpty()) }
    var bAddress by remember(biz) { mutableStateOf(biz?.address.orEmpty()) }
    var bType by remember(biz) { mutableStateOf(biz?.type ?: "typeGeneralStore") }

    var pinDraft by remember { mutableStateOf("") }
    var pinErr by remember { mutableStateOf("") }

    val photoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia(),
    ) { uri: Uri? ->
        if (uri != null) {
            val savedPath = copyAvatarToInternalStorage(context, uri)
            if (savedPath != null) onSetAvatarUri(savedPath)
        }
    }

    val exportDocLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json"),
    ) { uri: Uri? ->
        if (uri != null) {
            runCatching {
                context.contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(onBuildExportJson().toByteArray(Charsets.UTF_8))
                }
            }.onSuccess {
                onShowToast(t(lang, "exportDone"))
            }.onFailure {
                onShowToast(t(lang, "importFailed"))
            }
        }
    }

    val importDocLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument(),
    ) { uri: Uri? ->
        if (uri != null) {
            val text = runCatching {
                context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
            }.getOrNull()
            if (text.isNullOrBlank()) {
                onShowToast(t(lang, "importFailed"))
            } else {
                pendingImportText = text
            }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 14.dp, bottom = 110.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        // Profile Header Card
        item {
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = Color.White,
                border = BorderStroke(1.dp, CardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    val avatarPath = state.settings.user.avatarUri
                    Box(
                        modifier = Modifier
                            .size(64.dp)
                            .clip(CircleShape)
                            .background(IndigoPrimary)
                            .clickable {
                                photoPicker.launch(
                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly),
                                )
                            }
                            .testTag("profile_avatar_btn"),
                        contentAlignment = Alignment.Center,
                    ) {
                        if (avatarPath.isNotBlank() && File(avatarPath).exists()) {
                            AsyncImage(
                                model = File(avatarPath),
                                contentDescription = t(lang, "changePhoto"),
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize(),
                            )
                        } else {
                            Text(
                                text = initialsOf(userNameFor(state, lang)),
                                color = Color.White,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 22.sp,
                            )
                        }
                    }

                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = userNameFor(state, lang),
                            fontSize = 18.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = TextDark,
                        )
                        Text(
                            text = bizNameFor(state, lang),
                            fontSize = 13.sp,
                            color = TextMuted,
                        )
                        Text(
                            text = t(lang, "localProfile"),
                            fontSize = 11.sp,
                            color = EmeraldSuccess,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }

                    OutlinedButton(
                        onClick = { showEditModal = true },
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.height(48.dp).testTag("edit_profile_btn"),
                    ) {
                        Text(t(lang, "edit"), fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Quick Shortcuts Row
        item {
            SectionHeading(t(lang, "shortcuts"))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ShortcutButton(
                    label = t(lang, "visitingCards"),
                    icon = Icons.Outlined.Badge,
                    onClick = onOpenVisitingCards,
                    modifier = Modifier.weight(1f).testTag("shortcut_visiting_cards"),
                )
                ShortcutButton(
                    label = t(lang, "navWasooli"),
                    icon = Icons.Outlined.Payments,
                    onClick = { onNavigateTab(AppTab.WASOOLI) },
                    modifier = Modifier.weight(1f).testTag("shortcut_wasooli"),
                )
                ShortcutButton(
                    label = t(lang, "navCashbook"),
                    icon = Icons.Outlined.MenuBook,
                    onClick = { onNavigateTab(AppTab.CASHBOOK) },
                    modifier = Modifier.weight(1f).testTag("shortcut_cashbook"),
                )
            }
        }

        // Accordion 1: Business Info
        item {
            ProfileAccordion(
                title = t(lang, "businessInfo"),
                icon = Icons.Outlined.Storefront,
                expanded = openBizInfo,
                onToggle = { openBizInfo = !openBizInfo },
                testTag = "acc_business_info",
            ) {
                OutlinedTextField(value = bName, onValueChange = { bName = it }, label = { Text(t(lang, "businessName")) }, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(value = bOwner, onValueChange = { bOwner = it }, label = { Text(t(lang, "ownerName")) }, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(value = bPhone, onValueChange = { bPhone = it }, label = { Text(t(lang, "phone")) }, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(value = bAddress, onValueChange = { bAddress = it }, label = { Text(t(lang, "businessAddress")) }, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(8.dp))
                Text(t(lang, "businessType"), fontSize = 12.sp, fontWeight = FontWeight.Bold, color = TextMuted)
                Spacer(Modifier.height(4.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    BusinessTypes.take(3).forEach { bt ->
                        FilterChip(selected = bType == bt, onClick = { bType = bt }, label = { Text(t(lang, bt), fontSize = 11.sp) })
                    }
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    BusinessTypes.drop(3).forEach { bt ->
                        FilterChip(selected = bType == bt, onClick = { bType = bt }, label = { Text(t(lang, bt), fontSize = 11.sp) })
                    }
                }
                Spacer(Modifier.height(10.dp))
                Button(
                    onClick = { onSaveProfile(null, bName, bOwner, bPhone, bAddress, bType) },
                    colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                ) {
                    Text(t(lang, "save"), fontWeight = FontWeight.Bold)
                }
            }
        }

        // Accordion 2: App Settings (Language, Currency, PIN Lock, Privacy, Clear Data)
        item {
            ProfileAccordion(
                title = t(lang, "appSettings"),
                icon = Icons.Outlined.Settings,
                expanded = openAppSettings,
                onToggle = { openAppSettings = !openAppSettings },
                testTag = "acc_app_settings",
            ) {
                Text(t(lang, "language"), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                Spacer(Modifier.height(6.dp))
                LanguageTogglePill(lang = lang, onSelectLang = onSelectLang, lightSurface = true)

                Spacer(Modifier.height(14.dp))
                Text(t(lang, "currency"), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    CurrencyCode.entries.forEach { c ->
                        FilterChip(
                            selected = cur == c.code,
                            onClick = { onSelectCurrency(c.code) },
                            label = { Text(c.label, fontSize = 12.sp, fontWeight = FontWeight.Bold) },
                            modifier = Modifier.testTag("currency_${c.code}"),
                        )
                    }
                }

                Spacer(Modifier.height(14.dp))
                Text(t(lang, "appLock"), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                Text(t(lang, "appLockSub"), fontSize = 12.sp, color = TextMuted)
                Spacer(Modifier.height(6.dp))
                if (state.settings.pinEnabled) {
                    Button(
                        onClick = onRemovePin,
                        colors = ButtonDefaults.buttonColors(containerColor = DangerGhostBg, contentColor = DangerText),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth().height(48.dp).testTag("remove_pin_btn"),
                    ) {
                        Text(t(lang, "removePin"), fontWeight = FontWeight.Bold)
                    }
                } else {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        OutlinedTextField(
                            value = pinDraft,
                            onValueChange = { pinDraft = it.filter { ch -> ch.isDigit() }.take(4); pinErr = "" },
                            placeholder = { Text(t(lang, "setPinPlaceholder")) },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                            singleLine = true,
                            modifier = Modifier.weight(1f).testTag("set_pin_input"),
                        )
                        Button(
                            onClick = {
                                if (pinDraft.length != 4) {
                                    pinErr = t(lang, "pinLength")
                                } else {
                                    onSetPin(pinDraft)
                                    pinDraft = ""
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary),
                            modifier = Modifier.height(50.dp).testTag("set_pin_btn"),
                        ) {
                            Text(t(lang, "setPin"), fontWeight = FontWeight.Bold)
                        }
                    }
                    if (pinErr.isNotEmpty()) {
                        Text(pinErr, color = DangerText, fontSize = 12.sp)
                    }
                }

                Spacer(Modifier.height(14.dp))
                Button(
                    onClick = { confirmClear = true },
                    colors = ButtonDefaults.buttonColors(containerColor = DangerGhostBg, contentColor = DangerText),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp).testTag("clear_all_data_btn"),
                ) {
                    Text(t(lang, "clearData"), fontWeight = FontWeight.Bold)
                }
            }
        }

        // Accordion 3: Deleted Items Recycle Bin
        item {
            ProfileAccordion(
                title = "${t(lang, "deletedItems")} (${state.deletedItems.size})",
                icon = Icons.Outlined.DeleteSweep,
                expanded = openDeleted,
                onToggle = { openDeleted = !openDeleted },
                testTag = "acc_deleted_items",
            ) {
                if (state.deletedItems.isEmpty()) {
                    Text(t(lang, "noDeletedItems"), fontSize = 13.sp, color = TextMuted)
                } else {
                    state.deletedItems.forEach { d ->
                        val title = when (d.kind) {
                            "customer" -> d.customerData?.customer?.name ?: "?"
                            "entry" -> d.entryData?.let { if (it.type == "udhaar") it.item else t(lang, "cashMila") } ?: "?"
                            "cashbook" -> d.cashbookData?.let { "${it.category} (${fmtMoney(it.amount, cur)})" } ?: "?"
                            else -> "?"
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(title, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                OutlinedButton(onClick = { onRestoreDeleted(d.id) }, contentPadding = PaddingValues(horizontal = 10.dp)) {
                                    Text(t(lang, "restore"), fontSize = 12.sp)
                                }
                                OutlinedButton(
                                    onClick = { onPurgeDeleted(d.id) },
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = DangerText),
                                    contentPadding = PaddingValues(horizontal = 10.dp),
                                ) {
                                    Text(t(lang, "delete"), fontSize = 12.sp)
                                }
                            }
                        }
                        HorizontalDivider()
                    }
                }
            }
        }

        // Accordion 4: Backup & Restore JSON
        item {
            ProfileAccordion(
                title = t(lang, "backupRestore"),
                icon = Icons.Outlined.Backup,
                expanded = openBackup,
                onToggle = { openBackup = !openBackup },
                testTag = "acc_backup_restore",
            ) {
                Text(t(lang, "exportDesc"), fontSize = 12.sp, color = TextMuted)
                Spacer(Modifier.height(6.dp))
                Button(
                    onClick = { exportDocLauncher.launch("hisab-khata-backup-${todayISO()}.json") },
                    colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp).testTag("export_backup_btn"),
                ) {
                    Text(t(lang, "exportData"), fontWeight = FontWeight.Bold)
                }

                Spacer(Modifier.height(12.dp))
                Text(t(lang, "importDesc"), fontSize = 12.sp, color = TextMuted)
                Spacer(Modifier.height(6.dp))
                OutlinedButton(
                    onClick = { importDocLauncher.launch(arrayOf("application/json", "*/*")) },
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp).testTag("import_backup_btn"),
                ) {
                    Text(t(lang, "importData"), fontWeight = FontWeight.Bold)
                }
            }
        }

        // Support, Legal & About Actions
        item {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color.White,
                border = BorderStroke(1.dp, CardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(8.dp)) {
                    ProfileActionRow(t(lang, "whatsappHelpline"), Icons.Outlined.SupportAgent) {
                        openWhatsAppHelpline(context, t(lang, "helplineMsg"))
                    }
                    ProfileActionRow(t(lang, "emailSupport"), Icons.Outlined.Email) {
                        openEmailSupport(context)
                    }
                    ProfileActionRow(t(lang, "shareApp"), Icons.Outlined.Share) {
                        sharePlainText(context, "${t(lang, "shareAppText")} $APP_URL")
                    }
                    ProfileActionRow(t(lang, "privacyPolicy"), Icons.Outlined.PrivacyTip, onOpenPrivacy)
                    ProfileActionRow(t(lang, "termsOfService"), Icons.Outlined.Gavel, onOpenTerms)
                }
            }
        }

        item {
            Text(
                text = "${t(lang, "versionLabel")}: $APP_VERSION",
                fontSize = 12.sp,
                color = TextMuted,
                modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
            )
        }
    }

    if (showEditModal) {
        var uName by remember { mutableStateOf(state.settings.user.userName) }
        Dialog(onDismissRequest = { showEditModal = false }) {
            Surface(shape = RoundedCornerShape(18.dp), color = Color.White, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Text(t(lang, "editProfile"), fontWeight = FontWeight.ExtraBold, fontSize = 17.sp)
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = uName,
                        onValueChange = { uName = it },
                        label = { Text(t(lang, "yourName")) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Spacer(Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { showEditModal = false }, modifier = Modifier.weight(1f).height(48.dp)) { Text(t(lang, "cancel")) }
                        Button(
                            onClick = {
                                onSaveProfile(uName, null, null, null, null, null)
                                showEditModal = false
                            },
                            modifier = Modifier.weight(1f).height(48.dp),
                        ) { Text(t(lang, "save")) }
                    }
                }
            }
        }
    }

    pendingImportText?.let { raw ->
        ConfirmActionDialog(
            title = t(lang, "importData"),
            message = t(lang, "importConfirm"),
            confirmText = t(lang, "yes"),
            cancelText = t(lang, "cancel"),
            onConfirm = {
                pendingImportText = null
                onImportBackupJson(raw)
            },
            onDismiss = { pendingImportText = null },
        )
    }

    if (confirmClear) {
        ConfirmActionDialog(
            title = t(lang, "clearData"),
            message = t(lang, "clearDataConfirm"),
            confirmText = t(lang, "yes"),
            cancelText = t(lang, "cancel"),
            onConfirm = {
                confirmClear = false
                onClearAllData()
            },
            onDismiss = { confirmClear = false },
        )
    }
}

@Composable
private fun ShortcutButton(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = Color.White,
        border = BorderStroke(1.dp, CardBorder),
        modifier = modifier.clip(RoundedCornerShape(14.dp)).clickable(onClick = onClick),
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Icon(icon, contentDescription = label, tint = IndigoPrimary, modifier = Modifier.size(22.dp))
            Text(label, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = TextDark, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
private fun ProfileAccordion(
    title: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    expanded: Boolean,
    onToggle: () -> Unit,
    testTag: String,
    content: @Composable ColumnScope.() -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = Color.White,
        border = BorderStroke(1.dp, CardBorder),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable(onClick = onToggle)
                    .padding(14.dp)
                    .testTag(testTag),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Icon(icon, contentDescription = null, tint = IndigoPrimary)
                    Text(title, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextDark)
                }
                Icon(
                    imageVector = if (expanded) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore,
                    contentDescription = null,
                    tint = TextMuted,
                )
            }
            AnimatedVisibility(visible = expanded) {
                Column(modifier = Modifier.padding(start = 14.dp, end = 14.dp, bottom = 14.dp), content = content)
            }
        }
    }
}

@Composable
private fun ProfileActionRow(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    onClick: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Icon(icon, contentDescription = null, tint = IndigoPrimary, modifier = Modifier.size(20.dp))
            Text(label, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = TextDark)
        }
        Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = TextMuted)
    }
}

@Composable
fun VisitingCardsScreen(
    lang: String,
    state: AppState,
    onBack: () -> Unit,
    onShowToast: (String) -> Unit,
) {
    BackHandler(onBack = onBack)

    val context = LocalContext.current
    val biz = activeBusiness(state)
    var theme by remember { mutableStateOf(CardThemes.first()) }
    var cardBizName by remember(biz) { mutableStateOf(biz?.name?.ifBlank { bizNameFor(state, lang) } ?: bizNameFor(state, lang)) }
    var cardOwner by remember(biz) { mutableStateOf(biz?.owner?.ifBlank { userNameFor(state, lang) } ?: userNameFor(state, lang)) }
    var cardPhone by remember(biz) { mutableStateOf(biz?.phone.orEmpty()) }
    var cardAddress by remember(biz) { mutableStateOf(biz?.address.orEmpty()) }
    var cardTypeKey by remember(biz) { mutableStateOf(biz?.type ?: "typeGeneralStore") }

    val savePngLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("image/png"),
    ) { uri: Uri? ->
        if (uri != null) {
            val bmp = renderVisitingCardBitmap(
                theme = theme,
                businessName = cardBizName,
                typeLabel = t(lang, cardTypeKey),
                owner = cardOwner,
                phone = cardPhone,
                address = cardAddress,
            )
            runCatching {
                context.contentResolver.openOutputStream(uri)?.use { out ->
                    bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, out)
                }
            }.onSuccess { onShowToast(t(lang, "cardDownloaded")) }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { BackHeaderButton(lang = lang, onBack = onBack) }
        item { SectionHeading(t(lang, "visitingCards")) }

        // Live Preview Visiting Card
        item {
            Surface(
                shape = RoundedCornerShape(18.dp),
                shadowElevation = 6.dp,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.linearGradient(
                                listOf(Color(theme.fromHex), Color(theme.toHex)),
                            ),
                        )
                        .padding(20.dp),
                ) {
                    Column {
                        Text(
                            text = cardBizName.ifBlank { APP_NAME },
                            color = Color.White,
                            fontSize = 22.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        Text(
                            text = t(lang, cardTypeKey),
                            color = Color(theme.accentHex),
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Spacer(Modifier.height(14.dp))
                        if (cardOwner.isNotBlank()) Text(cardOwner, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                        if (cardPhone.isNotBlank()) Text(cardPhone, color = Color.White, fontSize = 14.sp)
                        if (cardAddress.isNotBlank()) Text(cardAddress, color = Color.White.copy(alpha = 0.85f), fontSize = 12.sp)
                    }
                }
            }
        }

        // Theme Selector
        item {
            Text(t(lang, "cardThemes"), fontWeight = FontWeight.Bold, fontSize = 13.sp, color = TextMuted)
            Spacer(Modifier.height(6.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                CardThemes.forEach { opt ->
                    FilterChip(
                        selected = theme.id == opt.id,
                        onClick = { theme = opt },
                        label = { Text(t(lang, opt.labelKey), fontSize = 12.sp, fontWeight = FontWeight.Bold) },
                        modifier = Modifier.testTag("card_theme_${opt.id}"),
                    )
                }
            }
        }

        // Action Buttons
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Button(
                    onClick = { savePngLauncher.launch("hisab-khata-card.png") },
                    colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.weight(1f).height(48.dp).testTag("save_card_png_btn"),
                ) {
                    Text(t(lang, "cardDownload"), fontWeight = FontWeight.Bold)
                }
                Button(
                    onClick = {
                        val bmp = renderVisitingCardBitmap(
                            theme = theme,
                            businessName = cardBizName,
                            typeLabel = t(lang, cardTypeKey),
                            owner = cardOwner,
                            phone = cardPhone,
                            address = cardAddress,
                        )
                        shareVisitingCardBitmap(context, bmp)
                        onShowToast(t(lang, "cardShared"))
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldAccent),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.weight(1f).height(48.dp).testTag("share_card_png_btn"),
                ) {
                    Text(t(lang, "cardShare"), fontWeight = FontWeight.Bold)
                }
            }
        }

        // Editable Card Details Form
        item {
            Surface(shape = RoundedCornerShape(16.dp), color = Color.White, border = BorderStroke(1.dp, CardBorder), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(t(lang, "cardFormTitle"), fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                    OutlinedTextField(value = cardBizName, onValueChange = { cardBizName = it }, label = { Text(t(lang, "businessName")) }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = cardOwner, onValueChange = { cardOwner = it }, label = { Text(t(lang, "ownerName")) }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = cardPhone, onValueChange = { cardPhone = it }, label = { Text(t(lang, "phone")) }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = cardAddress, onValueChange = { cardAddress = it }, label = { Text(t(lang, "businessAddress")) }, modifier = Modifier.fillMaxWidth())
                }
            }
        }
    }
}

@Composable
fun PrivacyPolicyScreen(lang: String, onBack: () -> Unit) {
    BackHandler(onBack = onBack)
    LegalTextScreen(
        lang = lang,
        title = t(lang, "privacyPolicy"),
        paragraphs = listOf(
            "Hisab Khata stores your entire ledger, customers, cashbook, and committees strictly on your device using local SQLite storage.",
            "We do not collect, transmit, sell, or store your financial records on external servers.",
            "Optional JSON backups exported by you remain completely under your control on your chosen device or storage location.",
            "Support Contact: $SUPPORT_EMAIL",
        ),
        onBack = onBack,
    )
}

@Composable
fun TermsOfServiceScreen(lang: String, onBack: () -> Unit) {
    BackHandler(onBack = onBack)
    LegalTextScreen(
        lang = lang,
        title = t(lang, "termsOfService"),
        paragraphs = listOf(
            "Hisab Khata is provided as an offline bookkeeping and committee management utility for personal and shopkeeper record keeping.",
            "Because data is stored solely on your device, you are responsible for keeping periodic JSON backups to protect against device loss.",
            "For questions or assistance, contact $SUPPORT_EMAIL.",
        ),
        onBack = onBack,
    )
}

@Composable
private fun LegalTextScreen(
    lang: String,
    title: String,
    paragraphs: List<String>,
    onBack: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .widthIn(max = 600.dp)
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        BackHeaderButton(lang = lang, onBack = onBack)
        Surface(shape = RoundedCornerShape(16.dp), color = Color.White, border = BorderStroke(1.dp, CardBorder), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(title, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, color = EmeraldDeep)
                paragraphs.forEach { p ->
                    Text(p, fontSize = 14.sp, color = TextDark, lineHeight = 20.sp)
                }
            }
        }
    }
}
