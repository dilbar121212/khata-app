package com.example

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class LaunchAndFlowRobolectricTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun appLaunchesAndNavigatesCleanly() {
        composeRule.waitUntil(timeoutMillis = 5000) {
            composeRule.onAllNodesWithTag("welcome_skip_btn").fetchSemanticsNodes().isNotEmpty()
        }
        composeRule.onNodeWithTag("welcome_skip_btn").assertIsDisplayed()
        composeRule.onNodeWithTag("lang_btn_en").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("welcome_skip_btn").performClick()

        composeRule.waitUntil(timeoutMillis = 5000) {
            composeRule.onAllNodesWithTag("add_customer_cta").fetchSemanticsNodes().isNotEmpty()
        }
        composeRule.onNodeWithTag("summary_lene_card").assertIsDisplayed()
        composeRule.onNodeWithTag("add_customer_cta").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("new_customer_name_input").performTextInput("Ali Store")
        composeRule.onNodeWithTag("save_customer_btn").performClick()
        composeRule.waitForIdle()

        // Navigate via Hub to Cashbook, BC List, Profile
        composeRule.onNodeWithTag("hub_fab").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("hub_tool_cashbook").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("save_cash_btn").assertIsDisplayed()

        composeRule.onNodeWithTag("nav_profile_tab").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("edit_profile_btn").assertIsDisplayed()
    }
}
