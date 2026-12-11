package com.example.model

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.roundToLong
import kotlin.random.Random

const val APP_NAME = "Hisab Khata"
const val APP_VERSION = "3.0.4"
const val SUPPORT_WHATSAPP = "923456434988"
const val SUPPORT_EMAIL = "silkylineai@gmail.com"
const val APP_URL = "https://dilbar121212.github.io/khata-app/"
const val OTHER_ITEM = "Other"

enum class AppLang(val code: String) {
    UR("ur"),
    RO("ro"),
    EN("en");

    companion object {
        fun fromCode(code: String?): AppLang = entries.firstOrNull { it.code == code } ?: UR
    }
}

enum class CurrencyCode(val code: String, val symbol: String, val label: String) {
    PKR("PKR", "Rs", "PKR — Rs"),
    INR("INR", "₹", "INR — ₹"),
    BDT("BDT", "৳", "BDT — ৳");

    companion object {
        fun fromCode(code: String?): CurrencyCode = entries.firstOrNull { it.code == code } ?: PKR
    }
}

object Categories {
    val electronics = listOf("Mobile", "Laptop", "TV", "Fridge", "Fan", "Washing Machine")
    val kirana = listOf("Chawal", "Cheeni", "Aata", "Ghee", "Daal", "Chai Patti")
    val order = listOf("electronics", "kirana", "general")

    fun presetsFor(cat: String): List<String> = when (cat) {
        "electronics" -> electronics
        "kirana" -> kirana
        else -> emptyList()
    }
}

val BusinessTypes = listOf(
    "typeGeneralStore",
    "typeKiranaShop",
    "typeMobile",
    "typeClothing",
    "typePharmacy",
    "typeOther",
)

@Serializable
data class Customer(
    val id: String,
    val name: String,
    val phone: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
data class LedgerEntry(
    val id: String,
    val customerId: String,
    val date: String,
    val type: String, // "udhaar" | "cash"
    val category: String? = null,
    val item: String = "",
    val qty: Double = 0.0,
    val rate: Double = 0.0,
    val amount: Long = 0L,
    val note: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
data class CashbookEntry(
    val id: String,
    val date: String,
    val type: String, // "in" | "out"
    val category: String = "sale", // "sale" | "wasooli" | "expense" | "other"
    val amount: Long = 0L,
    val note: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
data class BcMember(
    val id: String,
    val name: String,
    val phone: String = "",
    val joinedAt: Long = System.currentTimeMillis(),
)

@Serializable
data class BcDraw(
    val month: String,
    val winnerId: String,
    val cycle: Int = 0,
    val drawnAt: Long = System.currentTimeMillis(),
)

@Serializable
data class BcPayment(
    val month: String,
    val memberId: String,
    val paidAt: Long = System.currentTimeMillis(),
)

@Serializable
data class Committee(
    val id: String,
    val name: String,
    val monthlyAmount: Long,
    val targetMembers: Int,
    val startMonth: String,
    val createdAt: Long = System.currentTimeMillis(),
    val members: List<BcMember> = emptyList(),
    val draws: List<BcDraw> = emptyList(),
    val payments: List<BcPayment> = emptyList(),
)

@Serializable
data class DeletedCustomerPayload(
    val customer: Customer,
    val entries: List<LedgerEntry> = emptyList(),
)

@Serializable
data class DeletedItem(
    val id: String,
    val kind: String, // "entry" | "customer" | "cashbook"
    val entryData: LedgerEntry? = null,
    val cashbookData: CashbookEntry? = null,
    val customerData: DeletedCustomerPayload? = null,
    val deletedAt: Long = System.currentTimeMillis(),
)

@Serializable
data class UserProfile(
    val authMode: String = "local",
    val userName: String = "",
    val avatarUri: String = "",
)

@Serializable
data class BusinessData(
    val customers: List<Customer> = emptyList(),
    val entries: List<LedgerEntry> = emptyList(),
    val cashbook: List<CashbookEntry> = emptyList(),
    val committees: List<Committee> = emptyList(),
    val deletedItems: List<DeletedItem> = emptyList(),
)

@Serializable
data class BusinessProfile(
    val id: String,
    val name: String = "",
    val owner: String = "",
    val phone: String = "",
    val address: String = "",
    val type: String = "typeGeneralStore",
    val data: BusinessData = BusinessData(),
)

@Serializable
data class AppSettings(
    val lang: String? = null,
    val businessName: String = APP_NAME,
    val pinHash: String? = null,
    val pinEnabled: Boolean = false,
    val currency: String = "PKR",
    val welcomed: Boolean = false,
    val user: UserProfile = UserProfile(),
    val businesses: List<BusinessProfile> = emptyList(),
    val activeBusinessId: String = "default",
)

@Serializable
data class AppState(
    val version: Int = 1,
    val customers: List<Customer> = emptyList(),
    val entries: List<LedgerEntry> = emptyList(),
    val cashbook: List<CashbookEntry> = emptyList(),
    val committees: List<Committee> = emptyList(),
    val deletedItems: List<DeletedItem> = emptyList(),
    val settings: AppSettings = AppSettings(),
)

@Serializable
data class BackupPayload(
    val app: String = APP_NAME,
    val version: Int = 1,
    val exportedAt: String = "",
    val customers: List<Customer> = emptyList(),
    val entries: List<LedgerEntry> = emptyList(),
    val cashbook: List<CashbookEntry> = emptyList(),
    val committees: List<Committee> = emptyList(),
    val settings: BackupSettings? = null,
)

@Serializable
data class BackupSettings(
    val lang: String? = null,
    val businessName: String = APP_NAME,
    val pinHash: String? = null,
    val pinEnabled: Boolean = false,
    val currency: String = "PKR",
    val welcomed: Boolean = true,
    val user: UserProfile = UserProfile(),
    val businesses: List<BusinessProfile>? = null,
    val activeBusinessId: String? = null,
)

data class CustomerTotals(
    val udhaar: Long,
    val cash: Long,
    val balance: Long,
)

data class CustomerMonthTotals(
    val udhaar: Long,
    val cash: Long,
)

data class CashbookTotals(
    val inTotal: Long,
    val outTotal: Long,
    val balance: Long,
)

data class DashboardTotals(
    val totalUdhaar: Long,
    val totalDena: Long,
    val cashBalance: Long,
    val cashIn: Long,
    val cashOut: Long,
    val todayUdhaar: Long,
    val todayCash: Long,
    val todayCount: Int,
)

data class BcBalanceSheet(
    val collected: Long,
    val distributed: Long,
    val balance: Long,
)

data class BcHisaab(
    val members: Int,
    val winners: Int,
    val distributed: Long,
    val pot: Long,
    val remainingDraws: Int,
    val remainingBalance: Long,
)

data class ReceiptData(
    val kind: String, // "payment" | "winner"
    val memberName: String,
    val committeeName: String,
    val month: String,
    val amount: Long,
    val amountText: String,
    val currency: String,
    val date: String,
    val status: String,
    val remainingBalance: Long,
    val remainingBalanceText: String,
    val remainingMonths: Int,
)

data class CardThemeOption(
    val id: String,
    val labelKey: String,
    val fromHex: Long,
    val toHex: Long,
    val accentHex: Long,
)

val CardThemes = listOf(
    CardThemeOption("blue", "themeBlue", 0xFF2563EB, 0xFF1E40AF, 0xFFBFDBFE),
    CardThemeOption("emerald", "themeEmerald", 0xFF059669, 0xFF065F46, 0xFFA7F3D0),
    CardThemeOption("slate", "themeSlate", 0xFF1C1C1E, 0xFF334155, 0xFFCBD5E1),
    CardThemeOption("purple", "themePurple", 0xFF635BFF, 0xFF6D28D9, 0xFFDDD6FE),
)

val KhataJson = Json {
    ignoreUnknownKeys = true
    encodeDefaults = true
    prettyPrint = true
}

// ---- Pure store logic ported 1:1 from src/store.js ----

fun newId(): String {
    val ts = System.currentTimeMillis().toString(36)
    val rnd = Random.nextInt(0x100000, 0xFFFFFF).toString(36)
    return ts + rnd
}

fun todayISO(): String = LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE)

fun monthKey(isoDate: String?): String = (isoDate ?: "").take(7)

fun thisMonthKey(): String = YearMonth.now().toString()

fun lastMonthKey(): String = YearMonth.now().minusMonths(1).toString()

private val MONTHS_EN = listOf("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
private val MONTHS_UR = listOf("جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون", "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر")

fun addMonths(key: String, n: Int): String {
    val parts = key.split("-")
    if (parts.size < 2) return key
    val y = parts[0].toIntOrNull() ?: return key
    val m = parts[1].toIntOrNull() ?: return key
    return try {
        YearMonth.of(y, m).plusMonths(n.toLong()).toString()
    } catch (_: Exception) {
        key
    }
}

fun monthLabel(key: String?, lang: String): String {
    val k = key ?: ""
    if (k.length < 7) return k
    val y = k.take(4)
    val m = k.substring(5, 7).toIntOrNull() ?: return k
    if (m !in 1..12) return k
    return if (lang == "ur") "${MONTHS_UR[m - 1]} $y" else "${MONTHS_EN[m - 1]} $y"
}

fun fmtDate(iso: String?): String {
    val s = iso ?: ""
    if (s.length < 10) return s
    val y = s.take(4)
    val m = s.substring(5, 7).toIntOrNull() ?: return s
    val d = s.substring(8, 10)
    if (m !in 1..12) return s
    return "$d ${MONTHS_EN[m - 1]} $y"
}

fun fmtMoney(amount: Long, currencyCode: String?): String {
    val sym = CurrencyCode.fromCode(currencyCode).symbol
    val formatted = java.text.NumberFormat.getNumberInstance(Locale.US).format(amount)
    return "$sym $formatted"
}

fun fmtMoney(amount: Double, currencyCode: String?): String = fmtMoney(amount.roundToLong(), currencyCode)

fun activeBusiness(state: AppState): BusinessProfile? {
    val list = state.settings.businesses
    if (list.isEmpty()) return null
    return list.firstOrNull { it.id == state.settings.activeBusinessId } ?: list.first()
}

fun customerTotals(entries: List<LedgerEntry>, customerId: String): CustomerTotals {
    var udhaar = 0L
    var cash = 0L
    for (e in entries) {
        if (e.customerId != customerId) continue
        if (e.type == "udhaar") udhaar += e.amount
        else if (e.type == "cash") cash += e.amount
    }
    return CustomerTotals(udhaar = udhaar, cash = cash, balance = udhaar - cash)
}

fun customerMonthTotals(entries: List<LedgerEntry>, customerId: String, key: String): CustomerMonthTotals {
    var udhaar = 0L
    var cash = 0L
    for (e in entries) {
        if (e.customerId != customerId) continue
        if (monthKey(e.date) != key) continue
        if (e.type == "udhaar") udhaar += e.amount
        else if (e.type == "cash") cash += e.amount
    }
    return CustomerMonthTotals(udhaar = udhaar, cash = cash)
}

fun cashbookTotals(list: List<CashbookEntry>): CashbookTotals {
    var inTotal = 0L
    var outTotal = 0L
    for (e in list) {
        if (e.type == "in") inTotal += e.amount
        else if (e.type == "out") outTotal += e.amount
    }
    return CashbookTotals(inTotal = inTotal, outTotal = outTotal, balance = inTotal - outTotal)
}

fun dashboardTotals(state: AppState, today: String = todayISO()): DashboardTotals {
    var totalUdhaar = 0L
    var totalDena = 0L
    for (c in state.customers) {
        val b = customerTotals(state.entries, c.id).balance
        if (b > 0) totalUdhaar += b
        else if (b < 0) totalDena += -b
    }
    val cb = cashbookTotals(state.cashbook)
    var todayUdhaar = 0L
    var todayCash = 0L
    var todayCount = 0
    for (e in state.entries) {
        if (e.date != today) continue
        todayCount++
        if (e.type == "udhaar") todayUdhaar += e.amount
        else if (e.type == "cash") todayCash += e.amount
    }
    return DashboardTotals(
        totalUdhaar = totalUdhaar,
        totalDena = totalDena,
        cashBalance = cb.balance,
        cashIn = cb.inTotal,
        cashOut = cb.outTotal,
        todayUdhaar = todayUdhaar,
        todayCash = todayCash,
        todayCount = todayCount,
    )
}

fun customerEntries(entries: List<LedgerEntry>, customerId: String, filter: String): List<LedgerEntry> {
    val key = when (filter) {
        "this" -> thisMonthKey()
        "last" -> lastMonthKey()
        else -> null
    }
    return entries.filter { e ->
        e.customerId == customerId && (key == null || monthKey(e.date) == key)
    }.sortedWith(compareByDescending<LedgerEntry> { it.date }.thenByDescending { it.createdAt })
}

data class EntryDraft(
    val type: String,
    val category: String?,
    val item: String,
    val qty: String,
    val rate: String,
    val amount: String,
    val date: String,
    val note: String,
)

fun validateEntry(draft: EntryDraft): String {
    if (draft.type == "udhaar") {
        if (draft.item.trim().isEmpty()) return "errItemRequired"
        if ((draft.qty.toDoubleOrNull() ?: 0.0) <= 0.0) return "errQtyRequired"
        if ((draft.rate.toDoubleOrNull() ?: 0.0) <= 0.0) return "errRateRequired"
        if (draft.category.isNullOrBlank()) return "errCategoryRequired"
    } else if (draft.type == "cash") {
        if ((draft.amount.toDoubleOrNull() ?: 0.0) <= 0.0) return "errAmountRequired"
    } else {
        return "errTypeRequired"
    }
    if (draft.date.isBlank()) return "errDateRequired"
    return ""
}

fun buildEntry(draft: EntryDraft, customerId: String): LedgerEntry {
    val qtyVal = draft.qty.toDoubleOrNull() ?: 0.0
    val rateVal = draft.rate.toDoubleOrNull() ?: 0.0
    val amtVal = draft.amount.toDoubleOrNull() ?: 0.0
    return LedgerEntry(
        id = newId(),
        customerId = customerId,
        date = draft.date.ifBlank { todayISO() },
        type = draft.type,
        category = if (draft.type == "udhaar") draft.category else null,
        item = if (draft.type == "udhaar") draft.item.trim() else "",
        qty = if (draft.type == "udhaar") qtyVal else 0.0,
        rate = if (draft.type == "udhaar") rateVal else 0.0,
        amount = if (draft.type == "udhaar") (qtyVal * rateVal).roundToLong() else amtVal.roundToLong(),
        note = draft.note.trim(),
        createdAt = System.currentTimeMillis(),
    )
}

// ---- PIN lock (exact deterministic Murmur-style hash ported from store.js) ----
fun hashPin(pin: String): String {
    var h1 = -0x21524111 // 0xdeadbeef.toInt()
    var h2 = 0x41c6ce57
    for (ch in pin) {
        val code = ch.code
        h1 = (h1 xor code) * 2654435761.toInt()
        h2 = (h2 xor code) * 1597334677
    }
    h1 = ((h1 xor (h1 ushr 16)) * 2246822507.toInt()) xor ((h2 xor (h2 ushr 13)) * 3266489909.toInt())
    h2 = ((h2 xor (h2 ushr 16)) * 2246822507.toInt()) xor ((h1 xor (h1 ushr 13)) * 3266489909.toInt())
    return h2.toUInt().toString(16) + h1.toUInt().toString(16)
}

fun pinMatches(pin: String, hash: String?): Boolean {
    if (hash.isNullOrEmpty()) return false
    return hashPin(pin) == hash
}

// ---- BC / Committee pure helpers ----
fun bcDuration(bc: Committee): Int = max(max(0, bc.targetMembers), bc.members.size)

fun bcCycle(bc: Committee): Int {
    val d = bcDuration(bc)
    if (d <= 0) return 0
    return bc.draws.size / d
}

fun bcMonths(bc: Committee): List<String> {
    val d = bcDuration(bc)
    if (d <= 0) return emptyList()
    val count = (bcCycle(bc) + 1) * d
    return (0 until count).map { addMonths(bc.startMonth, it) }
}

fun bcNextDrawMonth(bc: Committee): String? {
    val drawn = bc.draws.map { it.month }.toSet()
    return bcMonths(bc).firstOrNull { it !in drawn }
}

fun bcPot(bc: Committee): Long = bc.members.size.toLong() * bc.monthlyAmount

fun bcEligible(bc: Committee): List<BcMember> {
    val d = bcDuration(bc)
    val cycle = bcCycle(bc)
    val start = cycle * d
    val end = minOf(bc.draws.size, (cycle + 1) * d)
    val won = mutableSetOf<String>()
    for (i in start until end) {
        won.add(bc.draws[i].winnerId)
    }
    return bc.members.filter { it.id !in won }
}

fun bcMonthWinner(bc: Committee, month: String): BcMember? {
    val dr = bc.draws.firstOrNull { it.month == month } ?: return null
    return bc.members.firstOrNull { it.id == dr.winnerId } ?: BcMember(id = dr.winnerId, name = "?")
}

fun bcIsPaid(bc: Committee, month: String, memberId: String): Boolean =
    bc.payments.any { it.month == month && it.memberId == memberId }

fun bcPaidCount(bc: Committee, month: String): Int =
    bc.members.count { bcIsPaid(bc, month, it.id) }

fun bcWinners(bc: Committee): List<BcMember> =
    bc.draws.mapNotNull { bcMonthWinner(bc, it.month) }

fun bcLastDraw(bc: Committee): BcDraw? = bc.draws.lastOrNull()

fun bcHasReceived(bc: Committee, memberId: String): Boolean =
    bc.draws.any { it.winnerId == memberId }

fun bcHasPaidAny(bc: Committee, memberId: String): Boolean =
    bc.payments.any { it.memberId == memberId }

fun bcWinMonth(bc: Committee, memberId: String): String? =
    bc.draws.firstOrNull { it.winnerId == memberId }?.month

fun bcCurrentMonth(bc: Committee): String {
    bcNextDrawMonth(bc)?.let { return it }
    val months = bcMonths(bc)
    return months.lastOrNull() ?: bc.startMonth
}

fun bcBalanceSheet(bc: Committee): BcBalanceSheet {
    val collected = bc.payments.size.toLong() * bc.monthlyAmount
    val distributed = bc.draws.size.toLong() * bcPot(bc)
    return BcBalanceSheet(collected = collected, distributed = distributed, balance = collected - distributed)
}

fun bcCanAddMember(bc: Committee): Boolean {
    if (bc.targetMembers <= 0) return true
    return bc.members.size < bc.targetMembers
}

fun bcCanDeleteMember(bc: Committee, memberId: String): Boolean =
    !bcHasReceived(bc, memberId) && !bcHasPaidAny(bc, memberId)

fun bcHisaab(bc: Committee): BcHisaab {
    val members = bc.members.size
    val pot = bcPot(bc)
    val d = bcDuration(bc)
    val drawn = bc.draws.size
    val inCycle = if (d > 0) drawn % d else 0
    val remainingDraws = if (d > 0) (if (inCycle == 0) d else d - inCycle) else 0
    return BcHisaab(
        members = members,
        winners = drawn,
        distributed = drawn.toLong() * pot,
        pot = pot,
        remainingDraws = remainingDraws,
        remainingBalance = remainingDraws.toLong() * pot,
    )
}

fun buildReceiptData(
    currency: String,
    bc: Committee,
    member: BcMember,
    month: String,
    kind: String,
): ReceiptData {
    val isWinner = kind == "winner"
    val amount = if (isWinner) bcPot(bc) else bc.monthlyAmount
    val paidMonths = bc.payments.count { it.memberId == member.id }
    val remainingMonths = max(0, bcDuration(bc) - paidMonths)
    val hisaab = bcHisaab(bc)
    val remainingBalance = if (isWinner) hisaab.remainingBalance else remainingMonths.toLong() * bc.monthlyAmount
    return ReceiptData(
        kind = if (isWinner) "winner" else "payment",
        memberName = member.name,
        committeeName = bc.name,
        month = month,
        amount = amount,
        amountText = fmtMoney(amount, currency),
        currency = currency,
        date = todayISO(),
        status = if (isWinner) "received" else "paid",
        remainingBalance = remainingBalance,
        remainingBalanceText = fmtMoney(remainingBalance, currency),
        remainingMonths = if (isWinner) hisaab.remainingDraws else remainingMonths,
    )
}

fun receiptWhatsAppText(r: ReceiptData): String =
    "*Hisab Khata Receipt*\nMember: ${r.memberName}\nCommittee: ${r.committeeName}\nAmount: ${r.amountText}\nStatus: ${
        if (r.kind == "winner") "BC Received" else "Paid Successfully"
    }"

fun validateCommittee(name: String, monthlyAmount: String, startMonth: String): String {
    if (name.trim().isEmpty()) return "errNameRequired"
    if ((monthlyAmount.toDoubleOrNull() ?: 0.0) <= 0.0) return "errAmountRequired"
    if (startMonth.isBlank()) return "errDateRequired"
    return ""
}

fun buildCommittee(name: String, monthlyAmount: Long, targetMembers: Int, startMonth: String): Committee =
    Committee(
        id = newId(),
        name = name.trim(),
        monthlyAmount = monthlyAmount,
        targetMembers = max(2, targetMembers),
        startMonth = startMonth,
        createdAt = System.currentTimeMillis(),
    )

fun initialsOf(name: String?): String {
    val parts = (name ?: "").trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
    return when {
        parts.size >= 2 -> (parts[0].take(1) + parts[1].take(1)).uppercase()
        parts.size == 1 -> parts[0].take(2).uppercase()
        else -> "HK"
    }
}

fun absBalance(v: Long): Long = abs(v)
