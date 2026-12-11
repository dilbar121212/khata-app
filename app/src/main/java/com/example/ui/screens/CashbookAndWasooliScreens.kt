package com.example.ui.screens

import androidx.activity.compose.BackHandler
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
import com.example.i18n.bizNameFor
import com.example.i18n.t
import com.example.i18n.wasooliReminderText
import com.example.model.*
import com.example.ui.components.BackHeaderButton
import com.example.ui.components.ConfirmActionDialog
import com.example.ui.components.SectionHeading
import com.example.ui.theme.*
import com.example.util.shareTextToWhatsAppOrChooser
import kotlin.math.roundToLong

@Composable
fun CashbookScreen(
    lang: String,
    state: AppState,
    onBack: () -> Unit,
    onAddCashEntry: (date: String, type: String, category: String, amount: Long, note: String) -> Unit,
    onDeleteCashEntry: (id: String) -> Unit,
) {
    BackHandler(onBack = onBack)

    val cur = state.settings.currency
    val totals = remember(state.cashbook) { cashbookTotals(state.cashbook) }
    val today = remember { todayISO() }
    val todayTotals = remember(state.cashbook, today) {
        var tin = 0L
        var tout = 0L
        for (e in state.cashbook) {
            if (e.date == today) {
                if (e.type == "in") tin += e.amount else tout += e.amount
            }
        }
        tin to tout
    }
    val sorted = remember(state.cashbook) {
        state.cashbook.sortedWith(compareByDescending<CashbookEntry> { it.date }.thenByDescending { it.createdAt })
    }

    var type by remember { mutableStateOf("in") }
    var category by remember { mutableStateOf("sale") }
    var amount by remember { mutableStateOf("") }
    var date by remember { mutableStateOf(todayISO()) }
    var note by remember { mutableStateOf("") }
    var err by remember { mutableStateOf("") }
    var entryToDelete by remember { mutableStateOf<CashbookEntry?>(null) }

    val catLabel = fun(c: String): String = when (c) {
        "sale" -> t(lang, "catSale")
        "wasooli" -> t(lang, "catWasooli")
        "expense" -> t(lang, "catExpense")
        else -> t(lang, "catOther")
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { BackHeaderButton(lang = lang, onBack = onBack) }

        item {
            SectionHeading(t(lang, "navCashbook"))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                CashStatCard(t(lang, "cashIn"), fmtMoney(totals.inTotal, cur), EmeraldSuccess, Modifier.weight(1f))
                CashStatCard(t(lang, "cashOut"), fmtMoney(totals.outTotal, cur), SemanticRed, Modifier.weight(1f))
                CashStatCard(
                    t(lang, "cashBalance"),
                    fmtMoney(totals.balance, cur),
                    if (totals.balance >= 0) EmeraldReceipt else SemanticRed,
                    Modifier.weight(1f),
                )
            }
        }

        // Daily Totals card
        item {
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
                        Text(t(lang, "dailyTotals"), fontWeight = FontWeight.Bold, fontSize = 14.sp, color = TextDark)
                        Text(fmtDate(today), fontSize = 12.sp, color = TextMuted)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("+${fmtMoney(todayTotals.first, cur)}", fontWeight = FontWeight.ExtraBold, color = EmeraldSuccess)
                        Text("-${fmtMoney(todayTotals.second, cur)}", fontWeight = FontWeight.ExtraBold, color = SemanticRed)
                    }
                }
            }
        }

        // Add Cash Entry form
        item {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color.White,
                border = BorderStroke(1.dp, CardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text(t(lang, "addCashEntry"), fontSize = 16.sp, fontWeight = FontWeight.ExtraBold, color = TextDark)
                    Spacer(Modifier.height(10.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        listOf("in" to "cashIn", "out" to "cashOut").forEach { (k, labelKey) ->
                            val selected = type == k
                            val activeBg = if (k == "in") EmeraldSuccess else SemanticRed
                            Surface(
                                shape = RoundedCornerShape(10.dp),
                                color = if (selected) activeBg else MutedCardBg,
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .clickable {
                                        type = k
                                        category = if (k == "in") "sale" else "expense"
                                        err = ""
                                    }
                                    .testTag("cash_type_$k"),
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Text(
                                        text = t(lang, labelKey),
                                        color = if (selected) Color.White else TextDark,
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    Text(t(lang, "cashCategory"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                    Spacer(Modifier.height(6.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        listOf("sale", "wasooli", "expense", "other").forEach { cKey ->
                            FilterChip(
                                selected = category == cKey,
                                onClick = { category = cKey },
                                label = { Text(catLabel(cKey), fontSize = 12.sp, fontWeight = FontWeight.Bold) },
                                modifier = Modifier.testTag("cash_cat_$cKey"),
                            )
                        }
                    }

                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(
                        value = amount,
                        onValueChange = { amount = it; err = "" },
                        label = { Text(t(lang, "amount")) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth().testTag("cash_amount_input"),
                    )

                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(
                        value = date,
                        onValueChange = { date = it; err = "" },
                        label = { Text(t(lang, "date")) },
                        singleLine = true,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth().testTag("cash_date_input"),
                    )

                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(
                        value = note,
                        onValueChange = { note = it },
                        label = { Text(t(lang, "notePlaceholder")) },
                        singleLine = true,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth().testTag("cash_note_input"),
                    )

                    if (err.isNotEmpty()) {
                        Spacer(Modifier.height(6.dp))
                        Text(err, color = DangerText, fontSize = 13.sp)
                    }

                    Spacer(Modifier.height(12.dp))
                    Button(
                        onClick = {
                            val amtVal = amount.toDoubleOrNull() ?: 0.0
                            if (amtVal <= 0.0) {
                                err = t(lang, "errAmountRequired")
                                return@Button
                            }
                            if (date.isBlank()) {
                                err = t(lang, "errDateRequired")
                                return@Button
                            }
                            onAddCashEntry(date.trim(), type, category, amtVal.roundToLong(), note.trim())
                            amount = ""
                            note = ""
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().height(48.dp).testTag("save_cash_btn"),
                    ) {
                        Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(t(lang, "save"), fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        item { SectionHeading("${t(lang, "recentEntries")} (${sorted.size})") }

        if (sorted.isEmpty()) {
            item {
                Surface(shape = RoundedCornerShape(16.dp), color = MutedCardBg, modifier = Modifier.fillMaxWidth()) {
                    Text(t(lang, "noCashEntries"), color = Color(0xFF47635F), modifier = Modifier.padding(18.dp))
                }
            }
        } else {
            items(sorted, key = { it.id }) { e ->
                val isIn = e.type == "in"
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
                            Surface(
                                shape = RoundedCornerShape(999.dp),
                                color = if (isIn) EmeraldChipBg else RedSoftBg,
                            ) {
                                Text(
                                    text = "${if (isIn) t(lang, "cashIn") else t(lang, "cashOut")} · ${catLabel(e.category)}",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isIn) EmeraldDeep else DangerText,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                )
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = e.note.ifBlank { fmtDate(e.date) },
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                                color = TextDark,
                            )
                            if (e.note.isNotBlank()) {
                                Text(fmtDate(e.date), fontSize = 12.sp, color = TextMuted)
                            }
                        }

                        Text(
                            text = "${if (isIn) "+" else "-"}${fmtMoney(e.amount, cur)}",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = if (isIn) EmeraldSuccess else SemanticRed,
                        )

                        IconButton(
                            onClick = { entryToDelete = e },
                            modifier = Modifier.size(48.dp).testTag("delete_cash_btn_${e.id}"),
                        ) {
                            Icon(Icons.Filled.DeleteOutline, contentDescription = t(lang, "delete"), tint = DangerText)
                        }
                    }
                }
            }
        }
    }

    entryToDelete?.let { entry ->
        ConfirmActionDialog(
            title = t(lang, "deleteEntry"),
            message = "${catLabel(entry.category)} — ${fmtMoney(entry.amount, cur)}",
            confirmText = t(lang, "confirmDelete"),
            cancelText = t(lang, "cancel"),
            onConfirm = {
                onDeleteCashEntry(entry.id)
                entryToDelete = null
            },
            onDismiss = { entryToDelete = null },
        )
    }
}

@Composable
private fun CashStatCard(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = Color.White,
        border = BorderStroke(1.dp, CardBorder),
        modifier = modifier,
    ) {
        Column(modifier = Modifier.padding(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(label, fontSize = 11.sp, color = TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Spacer(Modifier.height(2.dp))
            Text(value, fontSize = 14.sp, fontWeight = FontWeight.ExtraBold, color = color, maxLines = 1)
        }
    }
}

@Composable
fun WasooliScreen(
    lang: String,
    state: AppState,
    onBack: () -> Unit,
    onOpenCustomer: (String) -> Unit,
) {
    BackHandler(onBack = onBack)

    val context = LocalContext.current
    val cur = state.settings.currency
    val bizName = bizNameFor(state, lang)
    val pending = remember(state.customers, state.entries) {
        state.customers
            .map { it to customerTotals(state.entries, it.id).balance }
            .filter { it.second > 0 }
            .sortedByDescending { it.second }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .widthIn(max = 600.dp),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 100.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { BackHeaderButton(lang = lang, onBack = onBack) }

        item {
            SectionHeading("${t(lang, "wasooli")} (${pending.size})")
            Text(t(lang, "wasooliSub"), fontSize = 13.sp, color = TextMuted)
        }

        if (pending.isEmpty()) {
            item {
                Surface(shape = RoundedCornerShape(16.dp), color = MutedCardBg, modifier = Modifier.fillMaxWidth()) {
                    Text(t(lang, "allSettled"), color = Color(0xFF47635F), modifier = Modifier.padding(20.dp))
                }
            }
        } else {
            items(pending, key = { it.first.id }) { (customer, bal) ->
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, CardBorder),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .clickable { onOpenCustomer(customer.id) }
                        .testTag("wasooli_card_${customer.id}"),
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(42.dp)
                                .clip(CircleShape)
                                .background(EmeraldReceipt),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(initialsOf(customer.name), color = Color.White, fontWeight = FontWeight.Bold)
                        }

                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = customer.name,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                                color = TextDark,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text(
                                text = fmtMoney(bal, cur),
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 16.sp,
                                color = SemanticRed,
                            )
                            if (customer.phone.isNotBlank()) {
                                Text(customer.phone, fontSize = 12.sp, color = TextMuted)
                            }
                        }

                        Button(
                            onClick = {
                                shareTextToWhatsAppOrChooser(
                                    context,
                                    wasooliReminderText(lang, bizName, customer.name, fmtMoney(bal, cur)),
                                )
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = WhatsAppGreen, contentColor = Color.White),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.height(48.dp).testTag("wasooli_remind_btn_${customer.id}"),
                        ) {
                            Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(t(lang, "remind"), fontSize = 13.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}
