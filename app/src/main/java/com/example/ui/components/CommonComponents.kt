package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.i18n.bizNameFor
import com.example.i18n.t
import com.example.model.*
import com.example.ui.theme.*
import com.example.util.openEmailSupport
import com.example.viewmodel.AppTab

@Composable
fun LanguageTogglePill(
    lang: String,
    onSelectLang: (String) -> Unit,
    lightSurface: Boolean = false,
    modifier: Modifier = Modifier,
) {
    val bgColor = if (lightSurface) Color(0xFFF1F2F4) else Color.White.copy(alpha = 0.15f)
    val borderColor = if (lightSurface) CardBorder else Color.White.copy(alpha = 0.35f)
    val options = listOf("ur" to "اردو", "ro" to "Roman", "en" to "EN")

    Surface(
        modifier = modifier.testTag("lang_toggle_pill"),
        shape = RoundedCornerShape(20.dp),
        color = bgColor,
        border = BorderStroke(1.dp, borderColor),
    ) {
        Row(
            modifier = Modifier.padding(3.dp),
            horizontalArrangement = Arrangement.spacedBy(2.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            options.forEach { (code, label) ->
                val active = lang == code
                val pillBg = when {
                    active && lightSurface -> IndigoPrimary
                    active -> Color.White
                    else -> Color.Transparent
                }
                val textColor = when {
                    active && lightSurface -> Color.White
                    active -> EmeraldDeep
                    lightSurface -> Color(0xFF374151)
                    else -> Color.White
                }
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(16.dp))
                        .background(pillBg)
                        .clickable { onSelectLang(code) }
                        .padding(horizontal = 9.dp, vertical = 6.dp)
                        .testTag("lang_btn_$code"),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = label,
                        color = textColor,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                    )
                }
            }
        }
    }
}

@Composable
fun KhataTopBar(
    lang: String,
    state: AppState,
    onSwitchBusiness: (String) -> Unit,
    onNewBusiness: () -> Unit,
    onSelectLang: (String) -> Unit,
    onRefresh: () -> Unit,
) {
    var menuExpanded by remember { mutableStateOf(false) }
    val businesses = state.settings.businesses
    val activeBiz = activeBusiness(state)

    Surface(
        color = CharcoalHeader,
        shape = RoundedCornerShape(bottomStart = 24.dp, bottomEnd = 24.dp),
        shadowElevation = 6.dp,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(modifier = Modifier.weight(1f, fill = false)) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color.White.copy(alpha = 0.10f),
                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.18f)),
                    modifier = Modifier
                        .clip(RoundedCornerShape(14.dp))
                        .clickable { menuExpanded = true }
                        .testTag("business_switcher_btn"),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Storefront,
                            contentDescription = t(lang, "switchBusiness"),
                            tint = Color.White,
                            modifier = Modifier.size(18.dp),
                        )
                        Text(
                            text = bizNameFor(state, lang),
                            color = Color.White,
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.widthIn(max = 130.dp),
                        )
                        Icon(
                            imageVector = Icons.Filled.KeyboardArrowDown,
                            contentDescription = null,
                            tint = Color.White,
                            modifier = Modifier.size(18.dp),
                        )
                    }
                }

                DropdownMenu(
                    expanded = menuExpanded,
                    onDismissRequest = { menuExpanded = false },
                ) {
                    Text(
                        text = t(lang, "switchBusiness"),
                        style = MaterialTheme.typography.labelSmall,
                        color = TextMuted,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
                    )
                    businesses.forEach { biz ->
                        val isActive = activeBiz?.id == biz.id
                        DropdownMenuItem(
                            text = {
                                Text(
                                    text = (if (isActive) "✓ " else "") + biz.name.ifBlank { t(lang, "defaultBusinessName") },
                                    fontWeight = if (isActive) FontWeight.Bold else FontWeight.Normal,
                                    color = if (isActive) IndigoPrimary else TextDark,
                                )
                            },
                            onClick = {
                                menuExpanded = false
                                onSwitchBusiness(biz.id)
                            },
                        )
                    }
                    HorizontalDivider()
                    DropdownMenuItem(
                        leadingIcon = {
                            Icon(Icons.Filled.Add, contentDescription = null, tint = IndigoPrimary)
                        },
                        text = {
                            Text(t(lang, "addBusiness"), color = IndigoPrimary, fontWeight = FontWeight.Bold)
                        },
                        onClick = {
                            menuExpanded = false
                            onNewBusiness()
                        },
                    )
                }
            }

            Spacer(Modifier.width(8.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                LanguageTogglePill(lang = lang, onSelectLang = onSelectLang)
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color.White.copy(alpha = 0.10f),
                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.18f)),
                    modifier = Modifier
                        .size(40.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .clickable(onClick = onRefresh)
                        .testTag("refresh_btn"),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Filled.Refresh,
                            contentDescription = t(lang, "refresh"),
                            tint = Color.White,
                            modifier = Modifier.size(20.dp),
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun FloatingBottomNav(
    lang: String,
    activeTab: AppTab,
    hubOpen: Boolean,
    onToggleHub: () -> Unit,
    onSelectTab: (AppTab) -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Surface(
            shape = CircleShape,
            color = if (hubOpen) IndigoPrimary else Color.White,
            border = BorderStroke(1.dp, if (hubOpen) IndigoPrimary else CardBorder),
            shadowElevation = 8.dp,
            modifier = Modifier
                .size(60.dp)
                .clip(CircleShape)
                .clickable(onClick = onToggleHub)
                .testTag("hub_fab"),
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Icon(
                    imageVector = if (hubOpen) Icons.Filled.Close else Icons.Filled.Menu,
                    contentDescription = t(lang, "hub"),
                    tint = if (hubOpen) Color.White else CharcoalHeader,
                    modifier = Modifier.size(22.dp),
                )
                Text(
                    text = if (hubOpen) t(lang, "close") else t(lang, "hub"),
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (hubOpen) Color.White else CharcoalHeader,
                    maxLines = 1,
                )
            }
        }

        Surface(
            shape = RoundedCornerShape(999.dp),
            color = Color.White,
            border = BorderStroke(1.dp, CardBorder),
            shadowElevation = 8.dp,
            modifier = Modifier.weight(1f),
        ) {
            Row(
                modifier = Modifier.padding(5.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                val isKhata = activeTab == AppTab.DASHBOARD
                val isProfile = activeTab == AppTab.PROFILE

                NavPillItem(
                    label = t(lang, "navKhata"),
                    icon = Icons.Outlined.Description,
                    active = isKhata,
                    onClick = { onSelectTab(AppTab.DASHBOARD) },
                    modifier = Modifier.weight(1f).testTag("nav_khata_tab"),
                )
                NavPillItem(
                    label = t(lang, "navProfile"),
                    icon = Icons.Outlined.Person,
                    active = isProfile,
                    onClick = { onSelectTab(AppTab.PROFILE) },
                    modifier = Modifier.weight(1f).testTag("nav_profile_tab"),
                )
            }
        }
    }
}

@Composable
private fun NavPillItem(
    label: String,
    icon: ImageVector,
    active: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        shape = RoundedCornerShape(999.dp),
        color = if (active) IndigoSoftBg else Color.Transparent,
        modifier = modifier
            .height(48.dp)
            .clip(RoundedCornerShape(999.dp))
            .clickable(onClick = onClick),
    ) {
        Row(
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 8.dp),
        ) {
            Icon(
                imageVector = icon,
                contentDescription = label,
                tint = if (active) IndigoPrimary else TextMuted,
                modifier = Modifier.size(18.dp),
            )
            Spacer(Modifier.width(6.dp))
            Text(
                text = label,
                color = if (active) IndigoPrimary else TextMuted,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp,
                maxLines = 1,
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HubBottomSheet(
    lang: String,
    onDismiss: () -> Unit,
    onSelectTab: (AppTab) -> Unit,
) {
    data class HubTool(val tab: AppTab, val icon: ImageVector, val labelKey: String)

    val tools = listOf(
        HubTool(AppTab.DASHBOARD, Icons.Outlined.Description, "navKhata"),
        HubTool(AppTab.CASHBOOK, Icons.Outlined.MenuBook, "navCashbook"),
        HubTool(AppTab.BC_LIST, Icons.Outlined.Layers, "navBc"),
        HubTool(AppTab.DRAW, Icons.Outlined.TrackChanges, "navDraw"),
        HubTool(AppTab.WASOOLI, Icons.Outlined.Payments, "navWasooli"),
        HubTool(AppTab.PROFILE, Icons.Outlined.Backup, "backupRestore"),
        HubTool(AppTab.HISTORY, Icons.Outlined.CalendarMonth, "navHistory"),
        HubTool(AppTab.MEMBERS, Icons.Outlined.Groups, "navMembers"),
    )

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = Color.White,
        shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp)
                .padding(bottom = 24.dp),
        ) {
            Text(
                text = t(lang, "hubTitle"),
                fontSize = 17.sp,
                fontWeight = FontWeight.ExtraBold,
                color = TextDark,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth().padding(bottom = 14.dp),
            )
            tools.chunked(2).forEach { pair ->
                Row(
                    modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    pair.forEach { tool ->
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = SoftCanvas,
                            border = BorderStroke(1.dp, CardBorder),
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(16.dp))
                                .clickable { onSelectTab(tool.tab) }
                                .testTag("hub_tool_${tool.tab.name.lowercase()}"),
                        ) {
                            Column(
                                modifier = Modifier.padding(vertical = 16.dp, horizontal = 10.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(44.dp)
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(IndigoSoftBg),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Icon(
                                        imageVector = tool.icon,
                                        contentDescription = t(lang, tool.labelKey),
                                        tint = IndigoPrimary,
                                        modifier = Modifier.size(22.dp),
                                    )
                                }
                                Text(
                                    text = t(lang, tool.labelKey),
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = CharcoalHeader,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(4.dp))
            Button(
                onClick = onDismiss,
                colors = ButtonDefaults.buttonColors(containerColor = MutedCardBg, contentColor = EmeraldReceipt),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth().height(48.dp),
            ) {
                Text(t(lang, "close"), fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
fun SectionHeading(title: String, modifier: Modifier = Modifier) {
    Row(
        modifier = modifier.padding(top = 12.dp, bottom = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier
                .width(4.dp)
                .height(18.dp)
                .clip(RoundedCornerShape(2.dp))
                .background(EmeraldAccent),
        )
        Spacer(Modifier.width(8.dp))
        Text(
            text = title,
            fontSize = 15.sp,
            fontWeight = FontWeight.ExtraBold,
            color = EmeraldDeep,
        )
    }
}

@Composable
fun BackHeaderButton(lang: String, onBack: () -> Unit, modifier: Modifier = Modifier) {
    Button(
        onClick = onBack,
        colors = ButtonDefaults.buttonColors(containerColor = MutedCardBg, contentColor = EmeraldReceipt),
        shape = RoundedCornerShape(12.dp),
        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
        modifier = modifier.height(48.dp).testTag("back_button"),
    ) {
        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = t(lang, "back"), modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(6.dp))
        Text(t(lang, "back"), fontWeight = FontWeight.Bold)
    }
}

@Composable
fun ToastBanner(message: String?, modifier: Modifier = Modifier) {
    AnimatedVisibility(
        visible = !message.isNullOrBlank(),
        enter = fadeIn(),
        exit = fadeOut(),
        modifier = modifier,
    ) {
        Surface(
            color = TextDark,
            shape = RoundedCornerShape(24.dp),
            shadowElevation = 6.dp,
            modifier = Modifier.padding(horizontal = 24.dp),
        ) {
            Text(
                text = message.orEmpty(),
                color = Color.White,
                fontSize = 14.sp,
                fontWeight = FontWeight.SemiBold,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(horizontal = 18.dp, vertical = 10.dp),
            )
        }
    }
}

@Composable
fun LegalFooterBar(
    lang: String,
    onOpenPrivacy: () -> Unit,
    onOpenTerms: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    Surface(
        color = Color(0xFFF2F7F5),
        modifier = modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 2.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            HorizontalDivider(thickness = 2.dp, color = EmeraldReceipt)
            Spacer(Modifier.height(14.dp))
            Text(
                text = t(lang, "legalSupport").uppercase(),
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 1.2.sp,
                color = Color(0xFF5B6B67),
            )
            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
            ) {
                OutlinedButton(
                    onClick = onOpenPrivacy,
                    border = BorderStroke(1.5.dp, EmeraldReceipt),
                    colors = ButtonDefaults.outlinedButtonColors(containerColor = Color.White, contentColor = EmeraldReceipt),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                ) {
                    Text(t(lang, "privacyPolicy"), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
                OutlinedButton(
                    onClick = onOpenTerms,
                    border = BorderStroke(1.5.dp, EmeraldReceipt),
                    colors = ButtonDefaults.outlinedButtonColors(containerColor = Color.White, contentColor = EmeraldReceipt),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                ) {
                    Text(t(lang, "termsOfService"), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
            }
            Spacer(Modifier.height(6.dp))
            OutlinedButton(
                onClick = { openEmailSupport(context) },
                border = BorderStroke(1.5.dp, EmeraldReceipt),
                colors = ButtonDefaults.outlinedButtonColors(containerColor = Color.White, contentColor = EmeraldReceipt),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
            ) {
                Text("Contact: $SUPPORT_EMAIL", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
            Spacer(Modifier.height(8.dp))
            Text(
                text = "Hisab Khata by Silkyline Studio",
                fontSize = 12.sp,
                color = Color(0xFF9CA3AF),
                modifier = Modifier.padding(bottom = 14.dp),
            )
        }
    }
}

@Composable
fun ConfirmActionDialog(
    title: String,
    message: String,
    confirmText: String,
    cancelText: String,
    isDestructive: Boolean = true,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title, fontWeight = FontWeight.Bold) },
        text = { Text(message) },
        confirmButton = {
            Button(
                onClick = onConfirm,
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (isDestructive) SemanticRed else IndigoPrimary,
                    contentColor = Color.White,
                ),
            ) {
                Text(confirmText, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(cancelText)
            }
        },
    )
}
