package com.example.data

import androidx.room.Entity
import androidx.room.PrimaryKey
import com.example.model.APP_NAME

@Entity(tableName = "app_settings")
data class SettingsEntity(
    @PrimaryKey val id: Int = 1,
    val lang: String? = null,
    val activeBusinessId: String = "default",
    val pinHash: String? = null,
    val pinEnabled: Boolean = false,
    val currency: String = "PKR",
    val welcomed: Boolean = false,
    val userName: String = "",
    val avatarUri: String = "",
)

@Entity(tableName = "businesses")
data class BusinessEntity(
    @PrimaryKey val id: String,
    val name: String = "",
    val owner: String = "",
    val phone: String = "",
    val address: String = "",
    val type: String = "typeGeneralStore",
    val createdAt: Long = System.currentTimeMillis(),
)

@Entity(tableName = "customers")
data class CustomerEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val name: String,
    val phone: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)

@Entity(tableName = "ledger_entries")
data class LedgerEntryEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val customerId: String,
    val date: String,
    val type: String,
    val category: String? = null,
    val item: String = "",
    val qty: Double = 0.0,
    val rate: Double = 0.0,
    val amount: Long = 0L,
    val note: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)

@Entity(tableName = "cashbook_entries")
data class CashbookEntryEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val date: String,
    val type: String,
    val category: String = "sale",
    val amount: Long = 0L,
    val note: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)

@Entity(tableName = "committees")
data class CommitteeEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val name: String,
    val monthlyAmount: Long,
    val targetMembers: Int,
    val startMonth: String,
    val createdAt: Long = System.currentTimeMillis(),
    val membersJson: String = "[]",
    val drawsJson: String = "[]",
    val paymentsJson: String = "[]",
)

@Entity(tableName = "deleted_items")
data class DeletedItemEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val kind: String,
    val payloadJson: String,
    val deletedAt: Long = System.currentTimeMillis(),
)
