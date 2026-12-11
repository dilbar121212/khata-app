package com.example.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import kotlinx.coroutines.flow.Flow

@Dao
interface KhataDao {
    @Query("SELECT * FROM app_settings WHERE id = 1")
    fun observeSettings(): Flow<SettingsEntity?>

    @Query("SELECT * FROM app_settings WHERE id = 1")
    suspend fun getSettings(): SettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertSettings(settings: SettingsEntity)

    @Query("SELECT * FROM businesses ORDER BY createdAt ASC")
    fun observeBusinesses(): Flow<List<BusinessEntity>>

    @Query("SELECT * FROM businesses ORDER BY createdAt ASC")
    suspend fun getBusinesses(): List<BusinessEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertBusiness(business: BusinessEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertBusinesses(businesses: List<BusinessEntity>)

    @Query("SELECT * FROM customers")
    fun observeCustomers(): Flow<List<CustomerEntity>>

    @Query("SELECT * FROM customers WHERE businessId = :businessId")
    suspend fun getCustomersForBusiness(businessId: String): List<CustomerEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCustomer(customer: CustomerEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCustomers(customers: List<CustomerEntity>)

    @Query("DELETE FROM customers WHERE id = :customerId")
    suspend fun deleteCustomerById(customerId: String)

    @Query("SELECT * FROM ledger_entries")
    fun observeEntries(): Flow<List<LedgerEntryEntity>>

    @Query("SELECT * FROM ledger_entries WHERE customerId = :customerId")
    suspend fun getEntriesForCustomer(customerId: String): List<LedgerEntryEntity>

    @Query("SELECT * FROM ledger_entries WHERE id = :entryId")
    suspend fun getEntryById(entryId: String): LedgerEntryEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertEntry(entry: LedgerEntryEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertEntries(entries: List<LedgerEntryEntity>)

    @Query("DELETE FROM ledger_entries WHERE id = :entryId")
    suspend fun deleteEntryById(entryId: String)

    @Query("DELETE FROM ledger_entries WHERE customerId = :customerId")
    suspend fun deleteEntriesByCustomer(customerId: String)

    @Query("SELECT * FROM cashbook_entries")
    fun observeCashbook(): Flow<List<CashbookEntryEntity>>

    @Query("SELECT * FROM cashbook_entries WHERE id = :id")
    suspend fun getCashbookById(id: String): CashbookEntryEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCashbook(entry: CashbookEntryEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCashbookEntries(entries: List<CashbookEntryEntity>)

    @Query("DELETE FROM cashbook_entries WHERE id = :id")
    suspend fun deleteCashbookById(id: String)

    @Query("SELECT * FROM committees")
    fun observeCommittees(): Flow<List<CommitteeEntity>>

    @Query("SELECT * FROM committees WHERE id = :id")
    suspend fun getCommitteeById(id: String): CommitteeEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCommittee(committee: CommitteeEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCommittees(committees: List<CommitteeEntity>)

    @Query("SELECT * FROM deleted_items ORDER BY deletedAt DESC")
    fun observeDeletedItems(): Flow<List<DeletedItemEntity>>

    @Query("SELECT * FROM deleted_items WHERE id = :id")
    suspend fun getDeletedItemById(id: String): DeletedItemEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDeletedItem(item: DeletedItemEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDeletedItems(items: List<DeletedItemEntity>)

    @Query("DELETE FROM deleted_items WHERE id = :id")
    suspend fun deleteDeletedItemById(id: String)

    @Query("DELETE FROM app_settings")
    suspend fun clearSettings()

    @Query("DELETE FROM businesses")
    suspend fun clearBusinesses()

    @Query("DELETE FROM customers")
    suspend fun clearCustomers()

    @Query("DELETE FROM ledger_entries")
    suspend fun clearEntries()

    @Query("DELETE FROM cashbook_entries")
    suspend fun clearCashbook()

    @Query("DELETE FROM committees")
    suspend fun clearCommittees()

    @Query("DELETE FROM deleted_items")
    suspend fun clearDeletedItems()

    @Transaction
    suspend fun clearAllTablesData() {
        clearSettings()
        clearBusinesses()
        clearCustomers()
        clearEntries()
        clearCashbook()
        clearCommittees()
        clearDeletedItems()
    }
}
