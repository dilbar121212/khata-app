package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.example.i18n.installmentReminderText
import com.example.i18n.paymentReceiptWhatsAppText
import com.example.i18n.t
import com.example.model.*
import com.example.ui.components.*
import com.example.ui.theme.*
import com.example.util.dialPhone
import com.example.util.shareTextToWhatsAppOrChooser
import kotlin.math.max
import kotlin.math.roundToLong

@Composable
fun CommitteePicker(
    lang: String,
    state: AppState,
    bc: Committee,
    onPick: (String) -> Unit,
    onOpenDetail: (String) -> Unit,
    onManageAll: () -> Unit,
) {
    var expanded by remember { mutableStateOf(false) }

    Surface(
        shape = RoundedCornerShape(16.dp),
        color = Color.White,
        border = BorderStroke(1.dp, CardBorder),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Box(modifier = Modifier.weight(1f)) {
                OutlinedButton(
                    onClick = { expanded = true },
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp).testTag("committee_picker_btn"),
                ) {
                    Text(
                        text = bc.name,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.weight(1f),
                    )
                    Icon(Icons.Filled.KeyboardArrowDown, contentDescription = t(lang, "selectCommittee"))
                }
                DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                    state.committees.forEach { item ->
                        DropdownMenuItem(
                            text = {
                                Text(
                                    text = (if (item.id == bc.id) "✓ " else "") + item.name,
                                    fontWeight = if (item.id == bc.id) FontWeight.Bold else FontWeight.Normal,
                                )
                            },
                            onClick = {
                                expanded = false
                                onPick(item.id)
                            },
                        )
                    }
                }
            }

            Button(
                onClick = { onOpenDetail(bc.id) },
                colors = ButtonDefaults.buttonColors(containerColor = MutedCardBg, contentColor = EmeraldReceipt),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.height(48.dp),
            ) {
                Text(t(lang, "viewAll"), fontSize = 13.sp, fontWeight = FontWeight.Bold)
            }

            Button(
                onClick = onManageAll,
                colors = ButtonDefaults.buttonColors(containerColor = MutedCardBg, contentColor = EmeraldReceipt),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.height(48.dp),
            ) {
                Text(t(lang, "manageBc"), fontSize = 13.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
fun BcListScreen(
    lang: String,
    state: AppState,
    onBack: () -> Unit,
    onCreateCommittee: (name: String, monthlyAmount: Long, targetMembers: Int, startMonth: String) -> Unit,
    onOpenBcDetail: (String) -> Unit,
) {
    BackHandler(onBack = onBack)

    val cur = state.settings.currency
    var showForm by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("") }
    var presetCount by remember { mutableStateOf("10") } // "10"|"20"|"30"|"custom"
    var customCount by remember { mutableStateOf("12") }
    var startMonth by remember { mutableStateOf(thisMonthKey()) }
    var err by remember { mutableStateOf("") }

    val effectiveMembers = max(
        2,
        (if (presetCount == "custom") customCount else presetCount).toIntOrNull() ?: 10,
    )
    val previewPot = ((amount.toDoubleOrNull() ?: 0.0).roundToLong()) * effectiveMembers

    LazyColumn(
        modifier = Modifier.fillMaxSize().widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { BackHeaderButton(lang = lang, onBack = onBack) }

        item {
            SectionHeading(t(lang, "bcTitle"))
            Text(t(lang, "bcSub"), fontSize = 13.sp, color = TextMuted)
            Spacer(Modifier.height(10.dp))
            Button(
                onClick = { showForm = !showForm },
                colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().height(48.dp).testTag("toggle_new_bc_btn"),
            ) {
                Icon(if (showForm) Icons.Filled.Close else Icons.Filled.Add, contentDescription = null)
                Spacer(Modifier.width(6.dp))
                Text(if (showForm) t(lang, "cancel") else t(lang, "newBc"), fontWeight = FontWeight.Bold)
            }
        }

        item {
            AnimatedVisibility(visible = showForm) {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, CardBorder),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        OutlinedTextField(
                            value = name,
                            onValueChange = { name = it; err = "" },
                            label = { Text(t(lang, "bcName")) },
                            placeholder = { Text(t(lang, "bcNamePlaceholder")) },
                            singleLine = true,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth().testTag("bc_name_input"),
                        )
                        Spacer(Modifier.height(8.dp))
                        OutlinedTextField(
                            value = amount,
                            onValueChange = { amount = it; err = "" },
                            label = { Text(t(lang, "monthlyAmount")) },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth().testTag("bc_amount_input"),
                        )
                        Spacer(Modifier.height(10.dp))
                        Text(t(lang, "membersCount"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                        Spacer(Modifier.height(6.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf("10", "20", "30", "custom").forEach { opt ->
                                FilterChip(
                                    selected = presetCount == opt,
                                    onClick = { presetCount = opt },
                                    label = {
                                        Text(
                                            if (opt == "custom") t(lang, "other") else opt,
                                            fontWeight = FontWeight.Bold,
                                        )
                                    },
                                    modifier = Modifier.testTag("bc_count_$opt"),
                                )
                            }
                        }
                        if (presetCount == "custom") {
                            Spacer(Modifier.height(6.dp))
                            OutlinedTextField(
                                value = customCount,
                                onValueChange = { customCount = it },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                        Spacer(Modifier.height(8.dp))
                        OutlinedTextField(
                            value = startMonth,
                            onValueChange = { startMonth = it; err = "" },
                            label = { Text("${t(lang, "startMonth")} (YYYY-MM)") },
                            singleLine = true,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth().testTag("bc_start_month_input"),
                        )
                        Spacer(Modifier.height(8.dp))
                        Surface(shape = RoundedCornerShape(10.dp), color = MintCardBg, modifier = Modifier.fillMaxWidth()) {
                            Row(
                                modifier = Modifier.padding(10.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text("${t(lang, "durationLabel")}: $effectiveMembers ${t(lang, "monthsUnit")}", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = EmeraldDeep)
                                Text("${t(lang, "pot")}: ${fmtMoney(previewPot, cur)}", fontSize = 13.sp, fontWeight = FontWeight.ExtraBold, color = EmeraldReceipt)
                            }
                        }
                        if (err.isNotEmpty()) {
                            Spacer(Modifier.height(6.dp))
                            Text(err, color = DangerText, fontSize = 13.sp)
                        }
                        Spacer(Modifier.height(12.dp))
                        Button(
                            onClick = {
                                val vErr = validateCommittee(name, amount, startMonth)
                                if (vErr.isNotEmpty()) {
                                    err = t(lang, vErr)
                                    return@Button
                                }
                                onCreateCommittee(
                                    name.trim(),
                                    amount.toDoubleOrNull()?.roundToLong() ?: 0L,
                                    effectiveMembers,
                                    startMonth.trim(),
                                )
                                name = ""
                                amount = ""
                                showForm = false
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth().height(48.dp).testTag("create_bc_btn"),
                        ) {
                            Text(t(lang, "createBc"), fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        if (state.committees.isEmpty()) {
            item {
                Surface(shape = RoundedCornerShape(16.dp), color = MutedCardBg, modifier = Modifier.fillMaxWidth()) {
                    Text(t(lang, "noBc"), color = Color(0xFF47635F), modifier = Modifier.padding(18.dp))
                }
            }
        } else {
            items(state.committees, key = { it.id }) { bc ->
                val dur = bcDuration(bc)
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, CardBorder),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .clickable { onOpenBcDetail(bc.id) }
                        .testTag("bc_list_card_${bc.id}"),
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Box(
                            modifier = Modifier.size(44.dp).clip(CircleShape).background(EmeraldReceipt),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(initialsOf(bc.name), color = Color.White, fontWeight = FontWeight.Bold)
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(bc.name, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = TextDark)
                            Text(
                                text = "${fmtMoney(bc.monthlyAmount, cur)}/${t(lang, "monthsUnit")} · ${bc.members.size}/$dur ${t(lang, "members")}",
                                fontSize = 12.sp,
                                color = TextMuted,
                            )
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(fmtMoney(bcPot(bc), cur), fontWeight = FontWeight.ExtraBold, color = EmeraldReceipt)
                            Text("${bc.draws.size}/$dur ${t(lang, "monthsDone")}", fontSize = 11.sp, color = TextMuted)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun MembersTabScreen(
    lang: String,
    state: AppState,
    bc: Committee?,
    onBack: () -> Unit,
    onPickBc: (String) -> Unit,
    onOpenBcDetail: (String) -> Unit,
    onManageBc: () -> Unit,
    onUpdateCommittee: (String, (Committee) -> Committee) -> Unit,
    onShowToast: (String) -> Unit,
) {
    BackHandler(onBack = onBack)

    val context = LocalContext.current
    val cur = state.settings.currency
    var showAdd by remember { mutableStateOf(false) }
    var mName by remember { mutableStateOf("") }
    var mPhone by remember { mutableStateOf("") }
    var editMember by remember { mutableStateOf<BcMember?>(null) }
    var deleteMember by remember { mutableStateOf<BcMember?>(null) }
    var receiptMember by remember { mutableStateOf<BcMember?>(null) }

    if (bc == null) {
        Column(modifier = Modifier.fillMaxSize().padding(14.dp)) {
            BackHeaderButton(lang = lang, onBack = onBack)
            Spacer(Modifier.height(14.dp))
            Surface(shape = RoundedCornerShape(16.dp), color = MutedCardBg, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(18.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(t(lang, "noCommittee"), color = Color(0xFF47635F))
                    Spacer(Modifier.height(10.dp))
                    Button(onClick = onManageBc, colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary)) {
                        Text(t(lang, "newBc"), fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
        return
    }

    val curMonth = bcCurrentMonth(bc)
    val dur = bcDuration(bc)
    val canAdd = bcCanAddMember(bc)

    LazyColumn(
        modifier = Modifier.fillMaxSize().widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { BackHeaderButton(lang = lang, onBack = onBack) }
        item {
            CommitteePicker(
                lang = lang,
                state = state,
                bc = bc,
                onPick = onPickBc,
                onOpenDetail = onOpenBcDetail,
                onManageAll = onManageBc,
            )
        }
        item {
            SectionHeading("${t(lang, "navMembers")} · ${monthLabel(curMonth, lang)}")
            Text(t(lang, "membersTabSub"), fontSize = 13.sp, color = TextMuted)
            Spacer(Modifier.height(8.dp))
            Button(
                onClick = {
                    if (!canAdd) onShowToast(t(lang, "bcFull")) else showAdd = !showAdd
                },
                colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth().height(48.dp).testTag("add_member_toggle_btn"),
            ) {
                Icon(if (showAdd) Icons.Filled.Close else Icons.Filled.PersonAdd, contentDescription = null)
                Spacer(Modifier.width(6.dp))
                Text("${t(lang, "addMember")} (${bc.members.size}/$dur)", fontWeight = FontWeight.Bold)
            }
        }

        item {
            AnimatedVisibility(visible = showAdd) {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, CardBorder),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        OutlinedTextField(
                            value = mName,
                            onValueChange = { mName = it },
                            label = { Text(t(lang, "memberName")) },
                            singleLine = true,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth().testTag("new_member_name_input"),
                        )
                        Spacer(Modifier.height(8.dp))
                        OutlinedTextField(
                            value = mPhone,
                            onValueChange = { mPhone = it },
                            label = { Text(t(lang, "phoneOptional")) },
                            singleLine = true,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth().testTag("new_member_phone_input"),
                        )
                        Spacer(Modifier.height(10.dp))
                        Button(
                            onClick = {
                                if (mName.trim().isEmpty()) {
                                    onShowToast(t(lang, "nameRequired"))
                                    return@Button
                                }
                                val member = BcMember(id = newId(), name = mName.trim(), phone = mPhone.trim())
                                onUpdateCommittee(bc.id) { curBc ->
                                    if (!bcCanAddMember(curBc)) curBc else curBc.copy(members = curBc.members + member)
                                }
                                mName = ""
                                mPhone = ""
                                showAdd = false
                                onShowToast(t(lang, "memberAdded"))
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth().height(48.dp).testTag("save_member_btn"),
                        ) {
                            Text(t(lang, "save"), fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        if (bc.members.isEmpty()) {
            item {
                Surface(shape = RoundedCornerShape(16.dp), color = MutedCardBg, modifier = Modifier.fillMaxWidth()) {
                    Text(t(lang, "noMembers"), color = Color(0xFF47635F), modifier = Modifier.padding(18.dp))
                }
            }
        } else {
            items(bc.members, key = { it.id }) { m ->
                val isPaid = bcIsPaid(bc, curMonth, m.id)
                val won = bcHasReceived(bc, m.id)
                val winMonth = bcWinMonth(bc, m.id)

                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, CardBorder),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Box(
                                modifier = Modifier.size(40.dp).clip(CircleShape).background(EmeraldReceipt),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(initialsOf(m.name), color = Color.White, fontWeight = FontWeight.Bold)
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(m.name, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextDark)
                                Text(
                                    text = buildString {
                                        if (m.phone.isNotBlank()) append(m.phone)
                                        if (won && winMonth != null) {
                                            if (isNotEmpty()) append(" · ")
                                            append("${t(lang, "bcReceived")} (${monthLabel(winMonth, lang)})")
                                        }
                                    }.ifBlank { t(lang, "bcPending") },
                                    fontSize = 12.sp,
                                    color = if (won) EmeraldSuccess else TextMuted,
                                )
                            }
                            FilterChip(
                                selected = isPaid,
                                onClick = {
                                    onUpdateCommittee(bc.id) { curBc ->
                                        val already = bcIsPaid(curBc, curMonth, m.id)
                                        val newPayments = if (already) {
                                            curBc.payments.filterNot { it.month == curMonth && it.memberId == m.id }
                                        } else {
                                            curBc.payments + BcPayment(month = curMonth, memberId = m.id)
                                        }
                                        curBc.copy(payments = newPayments)
                                    }
                                },
                                label = {
                                    Text(
                                        text = if (isPaid) "✓ ${t(lang, "paid")}" else t(lang, "unpaid"),
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 12.sp,
                                    )
                                },
                                modifier = Modifier.testTag("member_pay_toggle_${m.id}"),
                            )
                        }

                        Spacer(Modifier.height(8.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            if (m.phone.isNotBlank()) {
                                OutlinedButton(
                                    onClick = { dialPhone(context, m.phone) },
                                    shape = RoundedCornerShape(10.dp),
                                    contentPadding = PaddingValues(horizontal = 10.dp),
                                    modifier = Modifier.height(40.dp),
                                ) {
                                    Icon(Icons.Filled.Call, contentDescription = t(lang, "call"), modifier = Modifier.size(16.dp))
                                }
                            }
                            OutlinedButton(
                                onClick = {
                                    val txt = if (isPaid) {
                                        paymentReceiptWhatsAppText(lang, state, bc, m, curMonth)
                                    } else {
                                        installmentReminderText(lang, state, bc, m, curMonth)
                                    }
                                    shareTextToWhatsAppOrChooser(context, txt)
                                },
                                shape = RoundedCornerShape(10.dp),
                                contentPadding = PaddingValues(horizontal = 10.dp),
                                modifier = Modifier.height(40.dp),
                            ) {
                                Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(if (isPaid) t(lang, "shareReceipt") else t(lang, "remind"), fontSize = 12.sp)
                            }
                            if (isPaid) {
                                OutlinedButton(
                                    onClick = { receiptMember = m },
                                    shape = RoundedCornerShape(10.dp),
                                    contentPadding = PaddingValues(horizontal = 10.dp),
                                    modifier = Modifier.height(40.dp).testTag("member_receipt_btn_${m.id}"),
                                ) {
                                    Icon(Icons.Filled.ReceiptLong, contentDescription = t(lang, "viewReceipt"), modifier = Modifier.size(16.dp))
                                }
                            }
                            Spacer(Modifier.weight(1f))
                            IconButton(onClick = { editMember = m }, modifier = Modifier.size(40.dp)) {
                                Icon(Icons.Filled.Edit, contentDescription = t(lang, "edit"), modifier = Modifier.size(18.dp))
                            }
                            IconButton(
                                onClick = {
                                    if (!bcCanDeleteMember(bc, m.id)) {
                                        onShowToast(t(lang, "deleteBlocked"))
                                    } else {
                                        deleteMember = m
                                    }
                                },
                                modifier = Modifier.size(40.dp),
                            ) {
                                Icon(Icons.Filled.DeleteOutline, contentDescription = t(lang, "delete"), tint = DangerText, modifier = Modifier.size(18.dp))
                            }
                        }
                    }
                }
            }
        }
    }

    receiptMember?.let { rm ->
        ReceiptModalDialog(
            lang = lang,
            state = state,
            bc = bc,
            member = rm,
            month = curMonth,
            kind = "payment",
            onClose = { receiptMember = null },
        )
    }

    editMember?.let { em ->
        var eName by remember(em) { mutableStateOf(em.name) }
        var ePhone by remember(em) { mutableStateOf(em.phone) }
        Dialog(onDismissRequest = { editMember = null }) {
            Surface(shape = RoundedCornerShape(18.dp), color = Color.White, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Text(t(lang, "edit"), fontWeight = FontWeight.ExtraBold, fontSize = 17.sp)
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(value = eName, onValueChange = { eName = it }, label = { Text(t(lang, "name")) }, modifier = Modifier.fillMaxWidth())
                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(value = ePhone, onValueChange = { ePhone = it }, label = { Text(t(lang, "phone")) }, modifier = Modifier.fillMaxWidth())
                    Spacer(Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { editMember = null }, modifier = Modifier.weight(1f).height(48.dp)) { Text(t(lang, "cancel")) }
                        Button(
                            onClick = {
                                if (eName.trim().isNotEmpty()) {
                                    onUpdateCommittee(bc.id) { curBc ->
                                        curBc.copy(members = curBc.members.map {
                                            if (it.id == em.id) it.copy(name = eName.trim(), phone = ePhone.trim()) else it
                                        })
                                    }
                                    onShowToast(t(lang, "memberUpdated"))
                                    editMember = null
                                }
                            },
                            modifier = Modifier.weight(1f).height(48.dp),
                        ) { Text(t(lang, "save")) }
                    }
                }
            }
        }
    }

    deleteMember?.let { dm ->
        ConfirmActionDialog(
            title = t(lang, "deleteMember"),
            message = "${dm.name} — ${t(lang, "deleteMemberWarn")}",
            confirmText = t(lang, "confirmDelete"),
            cancelText = t(lang, "cancel"),
            onConfirm = {
                onUpdateCommittee(bc.id) { curBc ->
                    curBc.copy(
                        members = curBc.members.filterNot { it.id == dm.id },
                        payments = curBc.payments.filterNot { it.memberId == dm.id },
                    )
                }
                onShowToast(t(lang, "memberDeleted"))
                deleteMember = null
            },
            onDismiss = { deleteMember = null },
        )
    }
}

@Composable
fun DrawTabScreen(
    lang: String,
    state: AppState,
    bc: Committee?,
    onBack: () -> Unit,
    onPickBc: (String) -> Unit,
    onOpenBcDetail: (String) -> Unit,
    onManageBc: () -> Unit,
    onUpdateCommittee: (String, (Committee) -> Committee) -> Unit,
    onShowToast: (String) -> Unit,
) {
    BackHandler(onBack = onBack)

    var lastWin by remember { mutableStateOf<Pair<BcMember, String>?>(null) }

    if (bc == null) {
        Column(modifier = Modifier.fillMaxSize().padding(14.dp)) {
            BackHeaderButton(lang = lang, onBack = onBack)
            Spacer(Modifier.height(14.dp))
            Surface(shape = RoundedCornerShape(16.dp), color = MutedCardBg, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(18.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(t(lang, "noCommittee"), color = Color(0xFF47635F))
                    Spacer(Modifier.height(10.dp))
                    Button(onClick = onManageBc) { Text(t(lang, "newBc")) }
                }
            }
        }
        return
    }

    val eligible = bcEligible(bc)
    val nextMonth = bcNextDrawMonth(bc) ?: bcCurrentMonth(bc)
    val cycle = bcCycle(bc)

    LazyColumn(
        modifier = Modifier.fillMaxSize().widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { BackHeaderButton(lang = lang, onBack = onBack) }
        item {
            CommitteePicker(
                lang = lang,
                state = state,
                bc = bc,
                onPick = onPickBc,
                onOpenDetail = onOpenBcDetail,
                onManageAll = onManageBc,
            )
        }
        item {
            SectionHeading("${t(lang, "navDraw")} · ${monthLabel(nextMonth, lang)}")
            Text(t(lang, "drawTabSub"), fontSize = 13.sp, color = TextMuted)
        }
        item {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color.White,
                border = BorderStroke(1.dp, CardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    if (bc.members.size < 2) {
                        Text(t(lang, "needMembers"), color = TextMuted)
                    } else if (eligible.isEmpty()) {
                        Text(t(lang, "noEligible"), color = TextMuted)
                    } else {
                        SpinWheelWidget(
                            lang = lang,
                            members = eligible,
                            allCount = bc.members.size,
                            onResult = { winner ->
                                onUpdateCommittee(bc.id) { curBc ->
                                    val drawMonth = bcNextDrawMonth(curBc) ?: nextMonth
                                    if (curBc.draws.any { it.month == drawMonth }) curBc
                                    else curBc.copy(draws = curBc.draws + BcDraw(month = drawMonth, winnerId = winner.id, cycle = cycle))
                                }
                                lastWin = winner to nextMonth
                                onShowToast(t(lang, "drawSaved"))
                            },
                        )
                    }
                }
            }
        }
    }

    lastWin?.let { (winner, month) ->
        WinnerPopupDialog(
            lang = lang,
            state = state,
            bc = bc,
            winner = winner,
            month = month,
            onClose = { lastWin = null },
        )
    }
}

@Composable
fun HistoryTabScreen(
    lang: String,
    state: AppState,
    bc: Committee?,
    onBack: () -> Unit,
    onPickBc: (String) -> Unit,
    onOpenBcDetail: (String) -> Unit,
    onManageBc: () -> Unit,
) {
    BackHandler(onBack = onBack)

    val cur = state.settings.currency
    if (bc == null) {
        Column(modifier = Modifier.fillMaxSize().padding(14.dp)) {
            BackHeaderButton(lang = lang, onBack = onBack)
            Spacer(Modifier.height(14.dp))
            Surface(shape = RoundedCornerShape(16.dp), color = MutedCardBg, modifier = Modifier.fillMaxWidth()) {
                Text(t(lang, "noCommittee"), color = Color(0xFF47635F), modifier = Modifier.padding(18.dp))
            }
        }
        return
    }

    val sheet = bcBalanceSheet(bc)
    val months = bcMonths(bc)

    LazyColumn(
        modifier = Modifier.fillMaxSize().widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { BackHeaderButton(lang = lang, onBack = onBack) }
        item {
            CommitteePicker(
                lang = lang,
                state = state,
                bc = bc,
                onPick = onPickBc,
                onOpenDetail = onOpenBcDetail,
                onManageAll = onManageBc,
            )
        }
        item {
            SectionHeading(t(lang, "balanceSheet"))
            Text(t(lang, "historyTabSub"), fontSize = 13.sp, color = TextMuted)
            Spacer(Modifier.height(8.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                HistoryStatCard(t(lang, "totalCollected"), fmtMoney(sheet.collected, cur), EmeraldSuccess, Modifier.weight(1f))
                HistoryStatCard(t(lang, "totalDistributed"), fmtMoney(sheet.distributed, cur), IndigoPrimary, Modifier.weight(1f))
                HistoryStatCard(t(lang, "cashInHand"), fmtMoney(sheet.balance, cur), EmeraldReceipt, Modifier.weight(1f))
            }
        }

        item { SectionHeading(t(lang, "monthlyRecord")) }

        items(months, key = { it }) { m ->
            val winner = bcMonthWinner(bc, m)
            val paid = bcPaidCount(bc, m)
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = Color.White,
                border = BorderStroke(1.dp, CardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(monthLabel(m, lang), fontWeight = FontWeight.Bold, color = TextDark)
                        Text(
                            text = if (winner != null) "🏆 ${winner.name}" else t(lang, "bcPending"),
                            fontSize = 13.sp,
                            color = if (winner != null) EmeraldSuccess else TextMuted,
                        )
                    }
                    Text(
                        text = "$paid/${bc.members.size} ${t(lang, "paidCount")}",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = EmeraldReceipt,
                    )
                }
            }
        }
    }
}

@Composable
private fun HistoryStatCard(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Surface(shape = RoundedCornerShape(14.dp), color = Color.White, border = BorderStroke(1.dp, CardBorder), modifier = modifier) {
        Column(modifier = Modifier.padding(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(label, fontSize = 11.sp, color = TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Spacer(Modifier.height(2.dp))
            Text(value, fontSize = 14.sp, fontWeight = FontWeight.ExtraBold, color = color, maxLines = 1)
        }
    }
}

@Composable
fun BcDetailScreen(
    lang: String,
    state: AppState,
    bcId: String,
    onBack: () -> Unit,
    onUpdateCommittee: (String, (Committee) -> Committee) -> Unit,
    onShowToast: (String) -> Unit,
) {
    BackHandler(onBack = onBack)

    val cur = state.settings.currency
    val bc = state.committees.firstOrNull { it.id == bcId }
    if (bc == null) {
        LaunchedEffect(Unit) { onBack() }
        return
    }

    val hisaab = bcHisaab(bc)
    val eligible = bcEligible(bc)
    val nextMonth = bcNextDrawMonth(bc) ?: bcCurrentMonth(bc)
    val cycle = bcCycle(bc)
    var selectedMonth by remember(bc.id) { mutableStateOf(bcCurrentMonth(bc)) }
    var lastWin by remember { mutableStateOf<Pair<BcMember, String>?>(null) }

    LazyColumn(
        modifier = Modifier.fillMaxSize().widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { BackHeaderButton(lang = lang, onBack = onBack) }

        item {
            Surface(shape = RoundedCornerShape(16.dp), color = Color.White, border = BorderStroke(1.dp, CardBorder), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text(bc.name, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, color = TextDark)
                    Spacer(Modifier.height(4.dp))
                    Text("${t(lang, "perPerson")}: ${fmtMoney(bc.monthlyAmount, cur)} · ${t(lang, "durationLabel")}: ${bcDuration(bc)} ${t(lang, "monthsUnit")}", fontSize = 13.sp, color = TextMuted)
                    Spacer(Modifier.height(10.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        HistoryStatCard(t(lang, "pot"), fmtMoney(hisaab.pot, cur), EmeraldReceipt, Modifier.weight(1f))
                        HistoryStatCard(t(lang, "winnersSoFar"), "${hisaab.winners}", EmeraldSuccess, Modifier.weight(1f))
                        HistoryStatCard(t(lang, "remainingDraws"), "${hisaab.remainingDraws}", IndigoPrimary, Modifier.weight(1f))
                    }
                    Spacer(Modifier.height(8.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        HistoryStatCard(t(lang, "totalDistributed"), fmtMoney(hisaab.distributed, cur), TextDark, Modifier.weight(1f))
                        HistoryStatCard(t(lang, "remainingBalance"), fmtMoney(hisaab.remainingBalance, cur), SemanticRed, Modifier.weight(1f))
                    }
                }
            }
        }

        item {
            SectionHeading("${t(lang, "drawForMonth")}: ${monthLabel(nextMonth, lang)}")
            Surface(shape = RoundedCornerShape(16.dp), color = Color.White, border = BorderStroke(1.dp, CardBorder), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    if (bc.members.size < 2) {
                        Text(t(lang, "needMembers"), color = TextMuted)
                    } else if (eligible.isEmpty()) {
                        Text(t(lang, "noEligible"), color = TextMuted)
                    } else {
                        SpinWheelWidget(
                            lang = lang,
                            members = eligible,
                            allCount = bc.members.size,
                            onResult = { winner ->
                                onUpdateCommittee(bc.id) { curBc ->
                                    val drawMonth = bcNextDrawMonth(curBc) ?: nextMonth
                                    if (curBc.draws.any { it.month == drawMonth }) curBc
                                    else curBc.copy(draws = curBc.draws + BcDraw(month = drawMonth, winnerId = winner.id, cycle = cycle))
                                }
                                lastWin = winner to nextMonth
                                onShowToast(t(lang, "drawSaved"))
                            },
                        )
                    }
                }
            }
        }

        item { SectionHeading("${t(lang, "paymentsFor")} · ${monthLabel(selectedMonth, lang)}") }

        item {
            val months = bcMonths(bc)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                months.take(6).forEach { m ->
                    FilterChip(
                        selected = selectedMonth == m,
                        onClick = { selectedMonth = m },
                        label = { Text(monthLabel(m, lang), fontSize = 11.sp) },
                    )
                }
            }
        }

        items(bc.members, key = { it.id }) { m ->
            val isPaid = bcIsPaid(bc, selectedMonth, m.id)
            Surface(shape = RoundedCornerShape(14.dp), color = Color.White, border = BorderStroke(1.dp, CardBorder), modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(m.name, fontWeight = FontWeight.Bold, color = TextDark)
                    FilterChip(
                        selected = isPaid,
                        onClick = {
                            onUpdateCommittee(bc.id) { curBc ->
                                val already = bcIsPaid(curBc, selectedMonth, m.id)
                                val newPayments = if (already) {
                                    curBc.payments.filterNot { it.month == selectedMonth && it.memberId == m.id }
                                } else {
                                    curBc.payments + BcPayment(month = selectedMonth, memberId = m.id)
                                }
                                curBc.copy(payments = newPayments)
                            }
                        },
                        label = { Text(if (isPaid) "✓ ${t(lang, "paid")}" else t(lang, "unpaid"), fontWeight = FontWeight.Bold) },
                    )
                }
            }
        }
    }

    lastWin?.let { (winner, month) ->
        WinnerPopupDialog(
            lang = lang,
            state = state,
            bc = bc,
            winner = winner,
            month = month,
            onClose = { lastWin = null },
        )
    }
}
