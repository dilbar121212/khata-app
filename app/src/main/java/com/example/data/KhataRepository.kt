package com.example.data

import com.example.model.*
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.serialization.encodeToString
import java.time.Instant

class KhataRepository(private val dao: KhataDao) {

    @Suppress("UNCHECKED_CAST")
    val appState: Flow<AppState> = combine(
        dao.observeSettings(),
        dao.observeBusinesses(),
        dao.observeCustomers(),
        dao.observeEntries(),
        dao.observeCashbook(),
        dao.observeCommittees(),
        dao.observeDeletedItems(),
    ) { arr ->
        val settings = (arr[0] as SettingsEntity?) ?: SettingsEntity()
        val rawBusinesses = arr[1] as List<BusinessEntity>
        val customers = arr[2] as List<CustomerEntity>
        val entries = arr[3] as List<LedgerEntryEntity>
        val cashbook = arr[4] as List<CashbookEntryEntity>
        val committees = arr[5] as List<CommitteeEntity>
        val deleted = arr[6] as List<DeletedItemEntity>

        val businesses = if (rawBusinesses.isEmpty()) {
            listOf(BusinessEntity(id = "default", name = ""))
        } else {
            rawBusinesses
        }
        val activeBizId = businesses.firstOrNull { it.id == settings.activeBusinessId }?.id
            ?: businesses.first().id

        val profiles = businesses.map { b ->
            val bCust = customers.filter { it.businessId == b.id }.map { it.toModel() }
            val bEnt = entries.filter { it.businessId == b.id }.map { it.toModel() }
            val bCb = cashbook.filter { it.businessId == b.id }.map { it.toModel() }
            val bBc = committees.filter { it.businessId == b.id }.map { it.toModel() }
            val bDel = deleted.filter { it.businessId == b.id }.mapNotNull { it.toModel() }
            BusinessProfile(
                id = b.id,
                name = b.name,
                owner = b.owner,
                phone = b.phone,
                address = b.address,
                type = b.type,
                data = BusinessData(
                    customers = bCust,
                    entries = bEnt,
                    cashbook = bCb,
                    committees = bBc,
                    deletedItems = bDel,
                ),
            )
        }

        val activeProfile = profiles.firstOrNull { it.id == activeBizId } ?: profiles.first()
        AppState(
            version = 1,
            customers = activeProfile.data.customers,
            entries = activeProfile.data.entries,
            cashbook = activeProfile.data.cashbook,
            committees = activeProfile.data.committees,
            deletedItems = activeProfile.data.deletedItems,
            settings = AppSettings(
                lang = settings.lang,
                businessName = activeProfile.name,
                pinHash = settings.pinHash,
                pinEnabled = settings.pinEnabled,
                currency = settings.currency,
                welcomed = settings.welcomed,
                user = UserProfile(
                    authMode = "local",
                    userName = settings.userName,
                    avatarUri = settings.avatarUri,
                ),
                businesses = profiles,
                activeBusinessId = activeBizId,
            ),
        )
    }

    suspend fun ensureInitialized() {
        if (dao.getSettings() == null) {
            dao.upsertSettings(SettingsEntity())
        }
        if (dao.getBusinesses().isEmpty()) {
            dao.upsertBusiness(BusinessEntity(id = "default", name = ""))
        }
    }

    private suspend fun activeBusinessId(): String {
        ensureInitialized()
        val settings = dao.getSettings() ?: SettingsEntity()
        val businesses = dao.getBusinesses()
        return businesses.firstOrNull { it.id == settings.activeBusinessId }?.id
            ?: businesses.first().id
    }

    suspend fun finishWelcomeLocal(userName: String, shopName: String) {
        ensureInitialized()
        val current = dao.getSettings() ?: SettingsEntity()
        dao.upsertSettings(
            current.copy(
                welcomed = true,
                userName = if (userName.isNotBlank()) userName.trim() else current.userName,
            )
        )
        if (shopName.isNotBlank()) {
            val bizId = activeBusinessId()
            val biz = dao.getBusinesses().firstOrNull { it.id == bizId } ?: BusinessEntity(id = bizId)
            dao.upsertBusiness(biz.copy(name = shopName.trim()))
        }
    }

    suspend fun setLang(lang: String) {
        ensureInitialized()
        val current = dao.getSettings() ?: SettingsEntity()
        dao.upsertSettings(current.copy(lang = lang))
    }

    suspend fun setCurrency(currency: String) {
        ensureInitialized()
        val current = dao.getSettings() ?: SettingsEntity()
        dao.upsertSettings(current.copy(currency = currency))
    }

    suspend fun setPin(pin: String) {
        ensureInitialized()
        val current = dao.getSettings() ?: SettingsEntity()
        dao.upsertSettings(current.copy(pinHash = hashPin(pin), pinEnabled = true))
    }

    suspend fun removePin() {
        ensureInitialized()
        val current = dao.getSettings() ?: SettingsEntity()
        dao.upsertSettings(current.copy(pinHash = null, pinEnabled = false))
    }

    suspend fun setAvatarUri(uri: String) {
        ensureInitialized()
        val current = dao.getSettings() ?: SettingsEntity()
        dao.upsertSettings(current.copy(avatarUri = uri))
    }

    suspend fun saveProfile(
        userName: String?,
        businessName: String?,
        owner: String?,
        phone: String?,
        address: String?,
        type: String?,
    ) {
        ensureInitialized()
        val current = dao.getSettings() ?: SettingsEntity()
        if (userName != null) {
            dao.upsertSettings(current.copy(userName = userName.trim()))
        }
        val bizId = activeBusinessId()
        val biz = dao.getBusinesses().firstOrNull { it.id == bizId } ?: BusinessEntity(id = bizId)
        dao.upsertBusiness(
            biz.copy(
                name = businessName?.trim() ?: biz.name,
                owner = owner?.trim() ?: biz.owner,
                phone = phone?.trim() ?: biz.phone,
                address = address?.trim() ?: biz.address,
                type = type?.trim() ?: biz.type,
            )
        )
    }

    suspend fun switchBusiness(businessId: String) {
        ensureInitialized()
        val businesses = dao.getBusinesses()
        if (businesses.none { it.id == businessId }) return
        val current = dao.getSettings() ?: SettingsEntity()
        dao.upsertSettings(current.copy(activeBusinessId = businessId))
    }

    suspend fun createBusiness(name: String) {
        ensureInitialized()
        val prof = BusinessEntity(
            id = newId(),
            name = name.trim(),
            createdAt = System.currentTimeMillis(),
        )
        dao.upsertBusiness(prof)
        val current = dao.getSettings() ?: SettingsEntity()
        dao.upsertSettings(current.copy(activeBusinessId = prof.id))
    }

    suspend fun addCustomer(name: String, phone: String) {
        val bizId = activeBusinessId()
        dao.upsertCustomer(
            CustomerEntity(
                id = newId(),
                businessId = bizId,
                name = name.trim(),
                phone = phone.trim(),
                createdAt = System.currentTimeMillis(),
            )
        )
    }

    suspend fun addLedgerEntry(customerId: String, draft: EntryDraft) {
        val bizId = activeBusinessId()
        val entry = buildEntry(draft, customerId)
        dao.upsertEntry(entry.toEntity(bizId))
    }

    suspend fun softDeleteEntry(entryId: String) {
        val e = dao.getEntryById(entryId) ?: return
        dao.deleteEntryById(entryId)
        dao.upsertDeletedItem(
            DeletedItemEntity(
                id = newId(),
                businessId = e.businessId,
                kind = "entry",
                payloadJson = KhataJson.encodeToString(e.toModel()),
                deletedAt = System.currentTimeMillis(),
            )
        )
    }

    suspend fun softDeleteCustomer(customerId: String) {
        val bizId = activeBusinessId()
        val cust = dao.getCustomersForBusiness(bizId).firstOrNull { it.id == customerId } ?: return
        val entries = dao.getEntriesForCustomer(customerId).map { it.toModel() }
        dao.deleteCustomerById(customerId)
        dao.deleteEntriesByCustomer(customerId)
        val payload = DeletedCustomerPayload(customer = cust.toModel(), entries = entries)
        dao.upsertDeletedItem(
            DeletedItemEntity(
                id = newId(),
                businessId = bizId,
                kind = "customer",
                payloadJson = KhataJson.encodeToString(payload),
                deletedAt = System.currentTimeMillis(),
            )
        )
    }

    suspend fun addCashbookEntry(date: String, type: String, category: String, amount: Long, note: String) {
        val bizId = activeBusinessId()
        dao.upsertCashbook(
            CashbookEntryEntity(
                id = newId(),
                businessId = bizId,
                date = date,
                type = type,
                category = category,
                amount = amount,
                note = note.trim(),
                createdAt = System.currentTimeMillis(),
            )
        )
    }

    suspend fun softDeleteCashbook(id: String) {
        val c = dao.getCashbookById(id) ?: return
        dao.deleteCashbookById(id)
        dao.upsertDeletedItem(
            DeletedItemEntity(
                id = newId(),
                businessId = c.businessId,
                kind = "cashbook",
                payloadJson = KhataJson.encodeToString(c.toModel()),
                deletedAt = System.currentTimeMillis(),
            )
        )
    }

    suspend fun restoreDeleted(deletedId: String): Boolean {
        val d = dao.getDeletedItemById(deletedId) ?: return false
        val item = d.toModel() ?: return false
        when (item.kind) {
            "entry" -> item.entryData?.let { dao.upsertEntry(it.toEntity(d.businessId)) }
            "cashbook" -> item.cashbookData?.let { dao.upsertCashbook(it.toEntity(d.businessId)) }
            "customer" -> item.customerData?.let { payload ->
                dao.upsertCustomer(payload.customer.toEntity(d.businessId))
                dao.upsertEntries(payload.entries.map { it.toEntity(d.businessId) })
            }
            else -> return false
        }
        dao.deleteDeletedItemById(deletedId)
        return true
    }

    suspend fun purgeDeleted(deletedId: String) {
        dao.deleteDeletedItemById(deletedId)
    }

    suspend fun createCommittee(name: String, monthlyAmount: Long, targetMembers: Int, startMonth: String) {
        val bizId = activeBusinessId()
        val bc = buildCommittee(name, monthlyAmount, targetMembers, startMonth)
        dao.upsertCommittee(bc.toEntity(bizId))
    }

    suspend fun updateCommittee(committeeId: String, transform: (Committee) -> Committee) {
        val entity = dao.getCommitteeById(committeeId) ?: return
        val updated = transform(entity.toModel())
        dao.upsertCommittee(updated.toEntity(entity.businessId))
    }

    suspend fun clearAllData() {
        dao.clearAllTablesData()
        ensureInitialized()
    }

    fun buildExportJson(state: AppState): String {
        val payload = BackupPayload(
            app = APP_NAME,
            version = 1,
            exportedAt = Instant.now().toString(),
            customers = state.customers,
            entries = state.entries,
            cashbook = state.cashbook,
            committees = state.committees,
            settings = BackupSettings(
                lang = state.settings.lang,
                businessName = state.settings.businessName,
                pinHash = state.settings.pinHash,
                pinEnabled = state.settings.pinEnabled,
                currency = state.settings.currency,
                welcomed = true,
                user = state.settings.user,
                businesses = state.settings.businesses,
                activeBusinessId = state.settings.activeBusinessId,
            ),
        )
        return KhataJson.encodeToString(payload)
    }

    suspend fun importBackupJson(raw: String): Boolean {
        val parsed = try {
            KhataJson.decodeFromString<BackupPayload>(raw)
        } catch (_: Exception) {
            return false
        }
        if (parsed.app != APP_NAME && parsed.version != 1) return false

        dao.clearAllTablesData()
        val s = parsed.settings
        val profiles = if (!s?.businesses.isNullOrEmpty()) {
            s!!.businesses!!
        } else {
            val bizName = s?.businessName?.takeIf { it != APP_NAME } ?: ""
            listOf(
                BusinessProfile(
                    id = "default",
                    name = bizName,
                    data = BusinessData(
                        customers = parsed.customers,
                        entries = parsed.entries,
                        cashbook = parsed.cashbook,
                        committees = parsed.committees,
                    ),
                )
            )
        }
        val activeId = profiles.firstOrNull { it.id == s?.activeBusinessId }?.id ?: profiles.first().id
        val hasAnyData = profiles.any {
            it.data.customers.isNotEmpty() || it.data.entries.isNotEmpty() ||
                it.data.cashbook.isNotEmpty() || it.data.committees.isNotEmpty()
        }
        dao.upsertSettings(
            SettingsEntity(
                id = 1,
                lang = s?.lang,
                activeBusinessId = activeId,
                pinHash = s?.pinHash,
                pinEnabled = s?.pinEnabled ?: false,
                currency = s?.currency ?: "PKR",
                welcomed = if (hasAnyData) true else (s?.welcomed ?: false),
                userName = s?.user?.userName ?: "",
                avatarUri = s?.user?.avatarUri ?: "",
            )
        )
        dao.upsertBusinesses(
            profiles.map { b ->
                BusinessEntity(
                    id = b.id,
                    name = b.name,
                    owner = b.owner,
                    phone = b.phone,
                    address = b.address,
                    type = b.type.ifBlank { "typeGeneralStore" },
                )
            }
        )
        for (b in profiles) {
            val data = if (b.id == activeId && parsed.customers.isNotEmpty() && b.data.customers.isEmpty()) {
                BusinessData(parsed.customers, parsed.entries, parsed.cashbook, parsed.committees)
            } else {
                b.data
            }
            dao.upsertCustomers(data.customers.map { it.toEntity(b.id) })
            dao.upsertEntries(data.entries.map { it.toEntity(b.id) })
            dao.upsertCashbookEntries(data.cashbook.map { it.toEntity(b.id) })
            dao.upsertCommittees(data.committees.map { it.toEntity(b.id) })
            dao.upsertDeletedItems(data.deletedItems.map { it.toEntity(b.id) })
        }
        return true
    }
}

private fun CustomerEntity.toModel() = Customer(id = id, name = name, phone = phone, createdAt = createdAt)
private fun Customer.toEntity(bizId: String) = CustomerEntity(id = id, businessId = bizId, name = name, phone = phone, createdAt = createdAt)

private fun LedgerEntryEntity.toModel() = LedgerEntry(
    id = id, customerId = customerId, date = date, type = type, category = category,
    item = item, qty = qty, rate = rate, amount = amount, note = note, createdAt = createdAt,
)

private fun LedgerEntry.toEntity(bizId: String) = LedgerEntryEntity(
    id = id, businessId = bizId, customerId = customerId, date = date, type = type,
    category = category, item = item, qty = qty, rate = rate, amount = amount, note = note, createdAt = createdAt,
)

private fun CashbookEntryEntity.toModel() = CashbookEntry(
    id = id, date = date, type = type, category = category, amount = amount, note = note, createdAt = createdAt,
)

private fun CashbookEntry.toEntity(bizId: String) = CashbookEntryEntity(
    id = id, businessId = bizId, date = date, type = type, category = category, amount = amount, note = note, createdAt = createdAt,
)

private fun CommitteeEntity.toModel(): Committee {
    val members = runCatching { KhataJson.decodeFromString<List<BcMember>>(membersJson) }.getOrDefault(emptyList())
    val draws = runCatching { KhataJson.decodeFromString<List<BcDraw>>(drawsJson) }.getOrDefault(emptyList())
    val payments = runCatching { KhataJson.decodeFromString<List<BcPayment>>(paymentsJson) }.getOrDefault(emptyList())
    return Committee(
        id = id, name = name, monthlyAmount = monthlyAmount, targetMembers = targetMembers,
        startMonth = startMonth, createdAt = createdAt, members = members, draws = draws, payments = payments,
    )
}

private fun Committee.toEntity(bizId: String) = CommitteeEntity(
    id = id, businessId = bizId, name = name, monthlyAmount = monthlyAmount, targetMembers = targetMembers,
    startMonth = startMonth, createdAt = createdAt,
    membersJson = KhataJson.encodeToString(members),
    drawsJson = KhataJson.encodeToString(draws),
    paymentsJson = KhataJson.encodeToString(payments),
)

private fun DeletedItemEntity.toModel(): DeletedItem? = runCatching {
    when (kind) {
        "entry" -> DeletedItem(id = id, kind = kind, entryData = KhataJson.decodeFromString<LedgerEntry>(payloadJson), deletedAt = deletedAt)
        "cashbook" -> DeletedItem(id = id, kind = kind, cashbookData = KhataJson.decodeFromString<CashbookEntry>(payloadJson), deletedAt = deletedAt)
        "customer" -> DeletedItem(id = id, kind = kind, customerData = KhataJson.decodeFromString<DeletedCustomerPayload>(payloadJson), deletedAt = deletedAt)
        else -> null
    }
}.getOrNull()

private fun DeletedItem.toEntity(bizId: String): DeletedItemEntity {
    val json = when (kind) {
        "entry" -> KhataJson.encodeToString(entryData)
        "cashbook" -> KhataJson.encodeToString(cashbookData)
        "customer" -> KhataJson.encodeToString(customerData)
        else -> "{}"
    }
    return DeletedItemEntity(id = id, businessId = bizId, kind = kind, payloadJson = json, deletedAt = deletedAt)
}
