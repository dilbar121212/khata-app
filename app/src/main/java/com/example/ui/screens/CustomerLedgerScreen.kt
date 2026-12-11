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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Share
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
import com.example.i18n.categoryName
import com.example.i18n.cleanNum
import com.example.i18n.presetItemName
import com.example.i18n.statementWhatsAppText
import com.example.i18n.t
import com.example.model.*
import com.example.ui.components.BackHeaderButton
import com.example.ui.components.ConfirmActionDialog
import com.example.ui.theme.*
import com.example.util.shareTextToWhatsAppOrChooser
import kotlin.math.roundToLong

@Composable
fun CustomerLedgerScreen(
    lang: String,
    state: AppState,
    customerId: String,
    onBack: () -> Unit,
    onAddEntry: (customerId: String, draft: EntryDraft) -> Unit,
    onDeleteEntry: (entryId: String) -> Unit,
    onDeleteCustomer: (customerId: String) -> Unit,
) {
    BackHandler(onBack = onBack)

    val context = LocalContext.current
    val cur = state.settings.currency
    val customer = state.customers.firstOrNull { it.id == customerId }

    if (customer == null) {
        LaunchedEffect(Unit) { onBack() }
        return
    }

    val totals = remember(state.entries, customerId) {
        customerTotals(state.entries, customerId)
    }
    val monthTotals = remember(state.entries, customerId) {
        customerMonthTotals(state.entries, customerId, thisMonthKey())
    }

    var filter by remember { mutableStateOf("all") } // "all" | "this" | "last"
    var showForm by remember { mutableStateOf(false) }
    var entryToDelete by remember { mutableStateOf<LedgerEntry?>(null) }
    var confirmDeleteCustomer by remember { mutableStateOf(false) }

    val filteredList = remember(state.entries, customerId, filter) {
        customerEntries(state.entries, customerId, filter)
    }

    // Running balance computed chronologically (oldest -> newest)
    val runningBalanceMap = remember(state.entries, customerId) {
        val asc = state.entries
            .filter { it.customerId == customerId }
            .sortedWith(compareBy<LedgerEntry> { it.date }.thenBy { it.createdAt })
        val map = mutableMapOf<String, Long>()
        var run = 0L
        for (e in asc) {
            run += if (e.type == "udhaar") e.amount else -e.amount
            map[e.id] = run
        }
        map
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item {
            BackHeaderButton(lang = lang, onBack = onBack)
        }

        // Customer Header & Stats Card
        item {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color.White,
                border = BorderStroke(1.dp, CardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(52.dp)
                                .clip(CircleShape)
                                .background(EmeraldReceipt),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = initialsOf(customer.name),
                                color = Color.White,
                                fontSize = 20.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = customer.name,
                                fontSize = 19.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = TextDark,
                            )
                            if (customer.phone.isNotBlank()) {
                                Text(
                                    text = customer.phone,
                                    fontSize = 13.sp,
                                    color = TextMuted,
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(12.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        MiniLedgerStat(
                            label = t(lang, "totalUdhaar"),
                            value = fmtMoney(totals.udhaar, cur),
                            color = SemanticRed,
                            modifier = Modifier.weight(1f),
                        )
                        MiniLedgerStat(
                            label = t(lang, "totalCash"),
                            value = fmtMoney(totals.cash, cur),
                            color = EmeraldSuccess,
                            modifier = Modifier.weight(1f),
                        )
                        MiniLedgerStat(
                            label = t(lang, "balanceRemaining"),
                            value = fmtMoney(absBalance(totals.balance), cur),
                            color = if (totals.balance >= 0) SemanticRed else EmeraldSuccess,
                            modifier = Modifier.weight(1f),
                        )
                    }

                    Spacer(Modifier.height(10.dp))

                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = Color(0xFFF3F7F6),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            Text(
                                text = "${t(lang, "thisMonth")} (${monthLabel(thisMonthKey(), lang)}):",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                                color = TextMuted,
                            )
                            Spacer(Modifier.height(4.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(
                                    text = "${t(lang, "monthUdhaar")}: ${fmtMoney(monthTotals.udhaar, cur)}",
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = SemanticRed,
                                )
                                Text(
                                    text = "${t(lang, "monthCash")}: ${fmtMoney(monthTotals.cash, cur)}",
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = EmeraldSuccess,
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(12.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Button(
                            onClick = {
                                val asc = state.entries
                                    .filter { it.customerId == customer.id }
                                    .sortedWith(compareBy<LedgerEntry> { it.date }.thenBy { it.createdAt })
                                shareTextToWhatsAppOrChooser(
                                    context,
                                    statementWhatsAppText(lang, state, customer, asc, totals),
                                )
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = WhatsAppGreen, contentColor = Color.White),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.weight(1f).height(48.dp).testTag("share_statement_btn"),
                        ) {
                            Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(t(lang, "statement"), fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1)
                        }

                        Button(
                            onClick = { confirmDeleteCustomer = true },
                            colors = ButtonDefaults.buttonColors(containerColor = DangerGhostBg, contentColor = DangerText),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.height(48.dp).testTag("delete_customer_btn"),
                        ) {
                            Icon(Icons.Filled.DeleteOutline, contentDescription = t(lang, "delete"), modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(t(lang, "delete"), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                    }
                }
            }
        }

        // Toggle Add Entry Form Button
        item {
            Button(
                onClick = { showForm = !showForm },
                colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth().height(48.dp).testTag("toggle_entry_form_btn"),
            ) {
                Icon(if (showForm) Icons.Filled.Close else Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text(if (showForm) t(lang, "cancel") else t(lang, "addEntry"), fontWeight = FontWeight.Bold)
            }
        }

        // Expandable Entry Form
        item {
            AnimatedVisibility(visible = showForm) {
                LedgerEntryForm(
                    lang = lang,
                    currency = cur,
                    onSave = { draft ->
                        onAddEntry(customerId, draft)
                        showForm = false
                    },
                    onCancel = { showForm = false },
                )
            }
        }

        // Month Filter Chips
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                listOf("all" to "filterAll", "this" to "filterThisMonth", "last" to "filterLastMonth").forEach { (key, labelKey) ->
                    FilterChip(
                        selected = filter == key,
                        onClick = { filter = key },
                        label = { Text(t(lang, labelKey), fontWeight = FontWeight.Bold, fontSize = 13.sp) },
                        modifier = Modifier.testTag("ledger_filter_$key"),
                    )
                }
            }
        }

        // Ledger Entries List
        if (filteredList.isEmpty()) {
            item {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = MutedCardBg,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        text = t(lang, "noEntriesFilter"),
                        color = Color(0xFF47635F),
                        fontSize = 14.sp,
                        modifier = Modifier.padding(18.dp),
                    )
                }
            }
        } else {
            items(filteredList, key = { it.id }) { e ->
                val isUdhaar = e.type == "udhaar"
                val runBal = runningBalanceMap[e.id] ?: 0L

                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, CardBorder),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(999.dp),
                                    color = if (isUdhaar) RedSoftBg else EmeraldChipBg,
                                ) {
                                    Text(
                                        text = if (isUdhaar) t(lang, "udhaarLabel") else t(lang, "cashLabel"),
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isUdhaar) DangerText else EmeraldDeep,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                    )
                                }
                                if (!e.category.isNullOrBlank()) {
                                    Surface(
                                        shape = RoundedCornerShape(999.dp),
                                        color = MutedCardBg,
                                    ) {
                                        Text(
                                            text = categoryName(lang, e.category),
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            color = EmeraldReceipt,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                        )
                                    }
                                }
                            }

                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = if (isUdhaar) presetItemName(lang, e.item) else t(lang, "cashMila"),
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Bold,
                                color = TextDark,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )

                            val meta = buildString {
                                append(fmtDate(e.date))
                                if (isUdhaar && e.qty > 0) {
                                    append(" · ${e.qty.cleanNum()} × ${fmtMoney(e.rate, cur)}")
                                }
                                if (e.note.isNotBlank()) {
                                    append(" · ${e.note}")
                                }
                            }
                            Text(
                                text = meta,
                                fontSize = 12.sp,
                                color = TextMuted,
                            )
                        }

                        Column(horizontalAlignment = Alignment.End) {
                            Text(
                                text = "${if (isUdhaar) "+" else "-"}${fmtMoney(e.amount, cur)}",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = if (isUdhaar) SemanticRed else EmeraldSuccess,
                            )
                            Text(
                                text = "${t(lang, "balance")}: ${fmtMoney(runBal, cur)}",
                                fontSize = 11.sp,
                                color = TextMuted,
                            )
                        }

                        IconButton(
                            onClick = { entryToDelete = e },
                            modifier = Modifier.size(48.dp).testTag("delete_entry_btn_${e.id}"),
                        ) {
                            Icon(
                                imageVector = Icons.Filled.DeleteOutline,
                                contentDescription = t(lang, "delete"),
                                tint = DangerText,
                            )
                        }
                    }
                }
            }
        }
    }

    entryToDelete?.let { entry ->
        ConfirmActionDialog(
            title = t(lang, "deleteEntry"),
            message = if (entry.type == "udhaar") {
                "${presetItemName(lang, entry.item)} — ${fmtMoney(entry.amount, cur)}"
            } else {
                "${t(lang, "cashMila")} — ${fmtMoney(entry.amount, cur)}"
            },
            confirmText = t(lang, "confirmDelete"),
            cancelText = t(lang, "cancel"),
            onConfirm = {
                onDeleteEntry(entry.id)
                entryToDelete = null
            },
            onDismiss = { entryToDelete = null },
        )
    }

    if (confirmDeleteCustomer) {
        ConfirmActionDialog(
            title = t(lang, "deleteCustomer"),
            message = "${customer.name} — ${t(lang, "deleteCustomerWarn")}",
            confirmText = t(lang, "confirmDelete"),
            cancelText = t(lang, "cancel"),
            onConfirm = {
                confirmDeleteCustomer = false
                onDeleteCustomer(customer.id)
            },
            onDismiss = { confirmDeleteCustomer = false },
        )
    }
}

@Composable
private fun MiniLedgerStat(
    label: String,
    value: String,
    color: Color,
    modifier: Modifier = Modifier,
) {
    Surface(
        shape = RoundedCornerShape(10.dp),
        color = Color(0xFFF8FAFC),
        border = BorderStroke(1.dp, CardBorder),
        modifier = modifier,
    ) {
        Column(
            modifier = Modifier.padding(10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                text = label,
                fontSize = 11.sp,
                color = TextMuted,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Spacer(Modifier.height(2.dp))
            Text(
                text = value,
                fontSize = 14.sp,
                fontWeight = FontWeight.ExtraBold,
                color = color,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun LedgerEntryForm(
    lang: String,
    currency: String,
    onSave: (EntryDraft) -> Unit,
    onCancel: () -> Unit,
) {
    var type by remember { mutableStateOf("udhaar") }
    var category by remember { mutableStateOf("electronics") }
    var presetChoice by remember { mutableStateOf(Categories.electronics.first()) }
    var customItem by remember { mutableStateOf("") }
    var qty by remember { mutableStateOf("1") }
    var rate by remember { mutableStateOf("") }
    var cashAmount by remember { mutableStateOf("") }
    var date by remember { mutableStateOf(todayISO()) }
    var note by remember { mutableStateOf("") }
    var err by remember { mutableStateOf("") }
    var presetMenuOpen by remember { mutableStateOf(false) }

    val presets = remember(category) { Categories.presetsFor(category) }
    val needsCustom = category == "general" || presetChoice == OTHER_ITEM
    val effectiveItem = if (needsCustom) customItem else presetChoice
    val liveTotal = ((qty.toDoubleOrNull() ?: 0.0) * (rate.toDoubleOrNull() ?: 0.0)).roundToLong()

    Surface(
        shape = RoundedCornerShape(16.dp),
        color = Color.White,
        border = BorderStroke(1.dp, CardBorder),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Text(t(lang, "entryType"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                listOf("udhaar" to "udhaarDiya", "cash" to "cashMila").forEach { (key, labelKey) ->
                    val selected = type == key
                    val activeColor = if (key == "udhaar") SemanticRed else EmeraldSuccess
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = if (selected) activeColor else MutedCardBg,
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .clickable {
                                type = key
                                err = ""
                            }
                            .testTag("entry_type_$key"),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Text(
                                text = t(lang, labelKey),
                                color = if (selected) Color.White else TextDark,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                            )
                        }
                    }
                }
            }

            if (type == "udhaar") {
                Spacer(Modifier.height(12.dp))
                Text(t(lang, "category"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                Spacer(Modifier.height(6.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Categories.order.forEach { catKey ->
                        val active = category == catKey
                        FilterChip(
                            selected = active,
                            onClick = {
                                category = catKey
                                val list = Categories.presetsFor(catKey)
                                presetChoice = list.firstOrNull() ?: OTHER_ITEM
                                customItem = ""
                                err = ""
                            },
                            label = { Text(categoryName(lang, catKey), fontSize = 12.sp, fontWeight = FontWeight.Bold) },
                            modifier = Modifier.testTag("cat_chip_$catKey"),
                        )
                    }
                }

                if (presets.isNotEmpty()) {
                    Spacer(Modifier.height(8.dp))
                    Text(t(lang, "selectItem"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                    Spacer(Modifier.height(6.dp))
                    Box {
                        OutlinedTextField(
                            value = if (presetChoice == OTHER_ITEM) t(lang, "other") else presetItemName(lang, presetChoice),
                            onValueChange = {},
                            readOnly = true,
                            trailingIcon = {
                                IconButton(onClick = { presetMenuOpen = true }) {
                                    Icon(Icons.Filled.Add, contentDescription = t(lang, "selectItem"))
                                }
                            },
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { presetMenuOpen = true },
                        )
                        Box(
                            modifier = Modifier
                                .matchParentSize()
                                .clickable { presetMenuOpen = true },
                        )
                        DropdownMenu(expanded = presetMenuOpen, onDismissRequest = { presetMenuOpen = false }) {
                            presets.forEach { p ->
                                DropdownMenuItem(
                                    text = { Text(presetItemName(lang, p)) },
                                    onClick = {
                                        presetChoice = p
                                        presetMenuOpen = false
                                    },
                                )
                            }
                            DropdownMenuItem(
                                text = { Text(t(lang, "other"), fontWeight = FontWeight.Bold) },
                                onClick = {
                                    presetChoice = OTHER_ITEM
                                    presetMenuOpen = false
                                },
                            )
                        }
                    }
                }

                if (needsCustom) {
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = if (category == "general") t(lang, "itemName") else t(lang, "otherItemName"),
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF47635F),
                    )
                    Spacer(Modifier.height(6.dp))
                    OutlinedTextField(
                        value = customItem,
                        onValueChange = { customItem = it; err = "" },
                        placeholder = { Text(t(lang, "itemPlaceholder")) },
                        singleLine = true,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth().testTag("entry_item_input"),
                    )
                }

                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(t(lang, "quantity"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                        Spacer(Modifier.height(4.dp))
                        OutlinedTextField(
                            value = qty,
                            onValueChange = { qty = it; err = "" },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            singleLine = true,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth().testTag("entry_qty_input"),
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(t(lang, "rate"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                        Spacer(Modifier.height(4.dp))
                        OutlinedTextField(
                            value = rate,
                            onValueChange = { rate = it; err = "" },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            singleLine = true,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth().testTag("entry_rate_input"),
                        )
                    }
                }

                Spacer(Modifier.height(10.dp))
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = MintCardBg,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(t(lang, "total"), fontWeight = FontWeight.Bold, color = EmeraldDeep)
                        Text(
                            text = fmtMoney(liveTotal, currency),
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 18.sp,
                            color = EmeraldReceipt,
                        )
                    }
                }
            } else {
                Spacer(Modifier.height(12.dp))
                Text(t(lang, "amount"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                Spacer(Modifier.height(6.dp))
                OutlinedTextField(
                    value = cashAmount,
                    onValueChange = { cashAmount = it; err = "" },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().testTag("entry_cash_amount_input"),
                )
            }

            Spacer(Modifier.height(10.dp))
            Text(t(lang, "date"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
            Spacer(Modifier.height(4.dp))
            OutlinedTextField(
                value = date,
                onValueChange = { date = it; err = "" },
                placeholder = { Text("YYYY-MM-DD") },
                singleLine = true,
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth().testTag("entry_date_input"),
            )

            Spacer(Modifier.height(10.dp))
            Text(t(lang, "note"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
            Spacer(Modifier.height(4.dp))
            OutlinedTextField(
                value = note,
                onValueChange = { note = it },
                placeholder = { Text(t(lang, "notePlaceholder")) },
                singleLine = true,
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth().testTag("entry_note_input"),
            )

            if (err.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                Text(err, color = DangerText, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            }

            Spacer(Modifier.height(14.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                OutlinedButton(
                    onClick = onCancel,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.weight(1f).height(48.dp),
                ) {
                    Text(t(lang, "cancel"), fontWeight = FontWeight.Bold)
                }
                Button(
                    onClick = {
                        val draft = EntryDraft(
                            type = type,
                            category = if (type == "udhaar") category else null,
                            item = effectiveItem,
                            qty = qty,
                            rate = rate,
                            amount = cashAmount,
                            date = date,
                            note = note,
                        )
                        val vErr = validateEntry(draft)
                        if (vErr.isNotEmpty()) {
                            err = t(lang, vErr)
                            return@Button
                        }
                        onSave(draft)
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.weight(1f).height(48.dp).testTag("save_entry_btn"),
                ) {
                    Text(t(lang, "save"), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
