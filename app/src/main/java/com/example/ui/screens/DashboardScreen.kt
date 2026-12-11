package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.example.i18n.t
import com.example.model.*
import com.example.ui.components.SectionHeading
import com.example.ui.theme.*
import com.example.util.printCustomerListPdf
import kotlin.math.abs

@Composable
fun DashboardScreen(
    lang: String,
    state: AppState,
    onOpenCustomer: (String) -> Unit,
    onAddCustomer: (name: String, phone: String) -> Unit,
    onOpenBcList: () -> Unit,
    onOpenBcDetail: (String) -> Unit,
) {
    val context = LocalContext.current
    val cur = state.settings.currency
    val totals = remember(state.customers, state.entries, state.cashbook) {
        dashboardTotals(state)
    }

    var searchQuery by remember { mutableStateOf("") }
    var sortBy by remember { mutableStateOf("date") } // "date" | "name" | "balance"
    var filterMode by remember { mutableStateOf("all") } // "all" | "lene" | "dene"
    var sortExpanded by remember { mutableStateOf(false) }
    var showAddCustomer by remember { mutableStateOf(false) }

    val customerRows = remember(state.customers, state.entries, searchQuery, sortBy, filterMode) {
        val lastDateMap = mutableMapOf<String, String>()
        for (e in state.entries) {
            val prev = lastDateMap[e.customerId]
            if (prev == null || e.date > prev) lastDateMap[e.customerId] = e.date
        }
        val query = searchQuery.trim().lowercase()

        state.customers.map { c ->
            val bal = customerTotals(state.entries, c.id).balance
            Triple(c, bal, lastDateMap[c.id])
        }.filter { (c, bal, _) ->
            val matchQuery = query.isEmpty() ||
                c.name.lowercase().contains(query) ||
                c.phone.lowercase().contains(query)
            val matchFilter = when (filterMode) {
                "lene" -> bal > 0
                "dene" -> bal < 0
                else -> true
            }
            matchQuery && matchFilter
        }.sortedWith { a, b ->
            when (sortBy) {
                "name" -> a.first.name.compareTo(b.first.name, ignoreCase = true)
                "balance" -> abs(b.second).compareTo(abs(a.second))
                else -> {
                    val da = a.third ?: ""
                    val db = b.third ?: ""
                    if (da != db) db.compareTo(da) else b.first.createdAt.compareTo(a.first.createdAt)
                }
            }
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 600.dp)
                .align(Alignment.TopCenter),
            contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 14.dp, bottom = 156.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            // Rose & Mint Summary Cards
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Surface(
                        shape = RoundedCornerShape(18.dp),
                        color = RoseCardBg,
                        border = BorderStroke(1.dp, Color(0xFFFECDD3)),
                        modifier = Modifier.weight(1f).testTag("summary_lene_card"),
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(
                                    imageVector = Icons.Filled.ArrowOutward,
                                    contentDescription = null,
                                    tint = SemanticRed,
                                    modifier = Modifier.size(16.dp),
                                )
                                Text(
                                    text = t(lang, "leneHain"),
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = SemanticRed,
                                )
                            }
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = fmtMoney(totals.totalUdhaar, cur),
                                fontSize = 21.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = SemanticRed,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text(
                                text = t(lang, "totalUdhaarSub"),
                                fontSize = 11.sp,
                                color = Color(0xFF9F1239),
                            )
                        }
                    }

                    Surface(
                        shape = RoundedCornerShape(18.dp),
                        color = MintCardBg,
                        border = BorderStroke(1.dp, Color(0xFFA7F3D0)),
                        modifier = Modifier.weight(1f).testTag("summary_dene_card"),
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(
                                    imageVector = Icons.Filled.SouthWest,
                                    contentDescription = null,
                                    tint = EmeraldAccent,
                                    modifier = Modifier.size(16.dp),
                                )
                                Text(
                                    text = t(lang, "deneHain"),
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = EmeraldAccent,
                                )
                            }
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = fmtMoney(totals.totalDena, cur),
                                fontSize = 21.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = EmeraldAccent,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text(
                                text = t(lang, "totalDenaSub"),
                                fontSize = 11.sp,
                                color = EmeraldDeep,
                            )
                        }
                    }
                }
            }

            // Active Committee Banner Strip
            item {
                val primaryBc = state.committees.firstOrNull()
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, CardBorder),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .clickable {
                            if (primaryBc != null) onOpenBcDetail(primaryBc.id) else onOpenBcList()
                        }
                        .testTag("active_bc_strip"),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(IndigoSoftBg),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.Layers,
                                    contentDescription = t(lang, "activeBc"),
                                    tint = IndigoPrimary,
                                    modifier = Modifier.size(20.dp),
                                )
                            }
                            Column {
                                Text(
                                    text = primaryBc?.name ?: t(lang, "navBc"),
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp,
                                    color = TextDark,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Text(
                                    text = if (primaryBc != null) {
                                        "${t(lang, "pot")}: ${fmtMoney(bcPot(primaryBc), cur)} · ${primaryBc.members.size}/${bcDuration(primaryBc)}"
                                    } else {
                                        t(lang, "bcSub")
                                    },
                                    fontSize = 12.sp,
                                    color = TextMuted,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                        Icon(
                            imageVector = Icons.Filled.ChevronRight,
                            contentDescription = null,
                            tint = TextMuted,
                        )
                    }
                }
            }

            // Section Heading + Search + Sort + PDF Export + Filter Chips
            item {
                SectionHeading("${t(lang, "yourCustomers")} (${state.customers.size})")
                Spacer(Modifier.height(4.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        placeholder = { Text(t(lang, "searchCustomer"), fontSize = 14.sp) },
                        leadingIcon = {
                            Icon(Icons.Filled.Search, contentDescription = t(lang, "searchCustomer"), tint = TextMuted)
                        },
                        trailingIcon = {
                            if (searchQuery.isNotEmpty()) {
                                IconButton(onClick = { searchQuery = "" }) {
                                    Icon(Icons.Filled.Close, contentDescription = t(lang, "close"))
                                }
                            }
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = Color.White,
                            unfocusedContainerColor = Color.White,
                        ),
                        modifier = Modifier.weight(1f).testTag("customer_search_input"),
                    )

                    Box {
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = Color.White,
                            border = BorderStroke(1.dp, CardBorder),
                            modifier = Modifier
                                .height(52.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .clickable { sortExpanded = true }
                                .testTag("sort_dropdown_btn"),
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Filled.SwapVert, contentDescription = t(lang, "sortBy"), tint = CharcoalHeader, modifier = Modifier.size(18.dp))
                            }
                        }
                        DropdownMenu(expanded = sortExpanded, onDismissRequest = { sortExpanded = false }) {
                            listOf("date" to "sortDate", "name" to "sortName", "balance" to "sortBalance").forEach { (key, labelKey) ->
                                DropdownMenuItem(
                                    text = {
                                        Text(
                                            text = (if (sortBy == key) "✓ " else "") + t(lang, labelKey),
                                            fontWeight = if (sortBy == key) FontWeight.Bold else FontWeight.Normal,
                                        )
                                    },
                                    onClick = {
                                        sortBy = key
                                        sortExpanded = false
                                    },
                                )
                            }
                        }
                    }

                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = Color.White,
                        border = BorderStroke(1.dp, CardBorder),
                        modifier = Modifier
                            .height(52.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .clickable { printCustomerListPdf(context, lang, state) }
                            .testTag("export_pdf_btn"),
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Icon(Icons.Outlined.PictureAsPdf, contentDescription = t(lang, "exportPdf"), tint = IndigoPrimary, modifier = Modifier.size(18.dp))
                            Text("PDF", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = IndigoPrimary)
                        }
                    }
                }

                Spacer(Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    listOf("all" to "filterAll", "lene" to "filterLene", "dene" to "filterDene").forEach { (key, labelKey) ->
                        val selected = filterMode == key
                        FilterChip(
                            selected = selected,
                            onClick = { filterMode = key },
                            label = {
                                Text(
                                    text = t(lang, labelKey),
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp,
                                )
                            },
                            modifier = Modifier.testTag("filter_chip_$key"),
                        )
                    }
                }
            }

            if (customerRows.isEmpty()) {
                item {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MutedCardBg,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = if (state.customers.isEmpty()) t(lang, "noCustomers") else t(lang, "noMatch"),
                            color = Color(0xFF47635F),
                            fontSize = 14.sp,
                            modifier = Modifier.padding(20.dp),
                        )
                    }
                }
            } else {
                items(customerRows, key = { it.first.id }) { (customer, bal, lastDate) ->
                    val amtColor = when {
                        bal > 0 -> SemanticRed
                        bal < 0 -> EmeraldSuccess
                        else -> TextMuted
                    }
                    val statusLabel = when {
                        bal > 0 -> t(lang, "owesYou")
                        bal < 0 -> t(lang, "youOwe")
                        else -> t(lang, "settled")
                    }

                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = Color.White,
                        border = BorderStroke(1.dp, CardBorder),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .clickable { onOpenCustomer(customer.id) }
                            .testTag("customer_card_${customer.id}"),
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(44.dp)
                                    .clip(CircleShape)
                                    .background(EmeraldReceipt),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = initialsOf(customer.name),
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 16.sp,
                                )
                            }

                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = customer.name,
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = TextDark,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                val sub = buildString {
                                    if (customer.phone.isNotBlank()) append(customer.phone)
                                    if (lastDate != null) {
                                        if (isNotEmpty()) append(" · ")
                                        append(fmtDate(lastDate))
                                    }
                                    if (isEmpty()) append(statusLabel)
                                }
                                Text(
                                    text = sub,
                                    fontSize = 12.sp,
                                    color = TextMuted,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }

                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = fmtMoney(absBalance(bal), cur),
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = amtColor,
                                )
                                Text(
                                    text = statusLabel,
                                    fontSize = 11.sp,
                                    color = amtColor,
                                )
                            }
                        }
                    }
                }
            }
        }

        // Sticky Add Customer CTA above FloatingBottomNav
        Button(
            onClick = { showAddCustomer = true },
            colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
            shape = RoundedCornerShape(16.dp),
            elevation = ButtonDefaults.buttonElevation(defaultElevation = 6.dp),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .navigationBarsPadding()
                .padding(bottom = 86.dp, start = 16.dp, end = 16.dp)
                .widthIn(max = 560.dp)
                .fillMaxWidth()
                .height(50.dp)
                .testTag("add_customer_cta"),
        ) {
            Icon(Icons.Filled.PersonAdd, contentDescription = null, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text(t(lang, "addCustomer"), fontWeight = FontWeight.Bold, fontSize = 15.sp)
        }
    }

    if (showAddCustomer) {
        AddCustomerModal(
            lang = lang,
            onDismiss = { showAddCustomer = false },
            onSave = { name, phone ->
                onAddCustomer(name, phone)
                showAddCustomer = false
            },
        )
    }
}

@Composable
fun AddCustomerModal(
    lang: String,
    onDismiss: () -> Unit,
    onSave: (name: String, phone: String) -> Unit,
) {
    var name by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var err by remember { mutableStateOf("") }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = Color.White,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                Text(
                    text = t(lang, "addCustomer"),
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = CharcoalHeader,
                )
                Spacer(Modifier.height(14.dp))

                Text(t(lang, "name"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                Spacer(Modifier.height(6.dp))
                OutlinedTextField(
                    value = name,
                    onValueChange = {
                        name = it
                        if (err.isNotEmpty()) err = ""
                    },
                    placeholder = { Text(t(lang, "namePlaceholder")) },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth().testTag("new_customer_name_input"),
                )

                Spacer(Modifier.height(10.dp))
                Text(t(lang, "phoneOptional"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                Spacer(Modifier.height(6.dp))
                OutlinedTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    placeholder = { Text("0300-1234567") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth().testTag("new_customer_phone_input"),
                )

                if (err.isNotEmpty()) {
                    Spacer(Modifier.height(8.dp))
                    Text(err, color = DangerText, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }

                Spacer(Modifier.height(16.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    OutlinedButton(
                        onClick = onDismiss,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f).height(48.dp),
                    ) {
                        Text(t(lang, "cancel"), fontWeight = FontWeight.Bold)
                    }
                    Button(
                        onClick = {
                            if (name.trim().isEmpty()) {
                                err = t(lang, "nameRequired")
                                return@Button
                            }
                            onSave(name.trim(), phone.trim())
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f).height(48.dp).testTag("save_customer_btn"),
                    ) {
                        Text(t(lang, "save"), fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
fun NewBusinessModal(
    lang: String,
    onDismiss: () -> Unit,
    onCreate: (String) -> Unit,
) {
    var name by remember { mutableStateOf("") }
    var err by remember { mutableStateOf("") }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = Color.White,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                Text(
                    text = t(lang, "newBusinessTitle"),
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = CharcoalHeader,
                )
                Spacer(Modifier.height(12.dp))
                Text(t(lang, "shopName"), fontSize = 13.sp, fontWeight = FontWeight.Bold, color = Color(0xFF47635F))
                Spacer(Modifier.height(6.dp))
                OutlinedTextField(
                    value = name,
                    onValueChange = {
                        name = it
                        if (err.isNotEmpty()) err = ""
                    },
                    placeholder = { Text(t(lang, "shopNamePlaceholder")) },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth().testTag("new_business_name_input"),
                )
                if (err.isNotEmpty()) {
                    Spacer(Modifier.height(6.dp))
                    Text(err, color = DangerText, fontSize = 13.sp)
                }
                Spacer(Modifier.height(16.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    OutlinedButton(
                        onClick = onDismiss,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f).height(48.dp),
                    ) {
                        Text(t(lang, "cancel"), fontWeight = FontWeight.Bold)
                    }
                    Button(
                        onClick = {
                            if (name.trim().isEmpty()) {
                                err = t(lang, "nameRequired")
                                return@Button
                            }
                            onCreate(name.trim())
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary, contentColor = Color.White),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f).height(48.dp).testTag("create_business_btn"),
                    ) {
                        Text(t(lang, "save"), fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
