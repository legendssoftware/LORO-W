// Session sync query key – use for any hook that syncs session/profile so sign-out can invalidate it
const SESSION_SYNC_QUERY_KEY = ['session', 'sync'] as const;

export function getSessionSyncQueryKey(): readonly ['session', 'sync'] {
  return SESSION_SYNC_QUERY_KEY;
}

export { useAttMetrics } from './use-att-metrics';
export { useAttMetricsByUser } from './use-att-metrics-by-user';
export { useAttMetricsBatch } from './use-att-metrics-batch';
export { useApiClient } from './use-api-client';
export {
  useAttStatus,
  useAttCheckInMutation,
  useAttCheckOutMutation,
  useBreakMutation,
  useCheckInMutation,
  useCheckOutMutation,
  useUpdateVisitDetailsMutation,
  useUpdateCheckInPhotoMutation,
  useUpdateCheckOutPhotoMutation,
} from './use-att-status';
export { useAttendanceReport } from './use-attendance-report';
export {
  latestRepLocationsQueryKey,
  useLatestRepLocations,
} from './use-latest-rep-locations';
export { useRepLocationStream } from './use-rep-location-stream';
export {
  repJourneyQueryKey,
  useRepJourney,
} from './use-rep-journey';
export {
  ASSETS_QUERY_KEY_PREFIX,
  useAssetsInfinite,
  useAsset,
  useUserVehicleAssets,
  useSelectableVehicleAssets,
  useCreateAssetMutation,
  useUpdateAssetMutation,
  useDeleteAssetMutation,
} from './use-assets';
export { useBranches, getBranchDisplayLabel } from './use-branches';
export {
  CLIENTS_QUERY_KEY_PREFIX,
  invalidateClientQueries,
  useClients,
  useClientsInfinite,
  useClient,
  useCreateClientMutation,
  useUpdateClientMutation,
  useDeleteClientMutation,
  useRestoreClientMutation,
} from './use-clients';
export {
  CLIENTS_MAP_DATA_QUERY_KEY,
  useClientsMapData,
} from './use-clients-map-data';
export {
  COMPETITORS_QUERY_KEY_PREFIX,
  invalidateCompetitorQueries,
  useCompetitorsInfinite,
  useCompetitor,
  useCreateCompetitorMutation,
  useUpdateCompetitorMutation,
  useDeleteCompetitorMutation,
  useImportCompetitorsMutation,
  useGeocodeMapBatchMutation,
} from './use-competitors';
export {
  COMPETITORS_MAP_DATA_QUERY_KEY,
  COMPETITORS_MISSING_GEOCODE_QUERY_KEY,
  useCompetitorsMapData,
  useCompetitorsMissingGeocode,
} from './use-competitors-map-data';
export { useStoresSales, STORES_SALES_QUERY_KEY } from './use-stores-sales';
export {
  useProductsSales,
  PRODUCTS_SALES_QUERY_KEY,
} from './use-products-sales';
export {
  useSalesTeamComposition,
  SALES_TEAM_COMPOSITION_QUERY_KEY,
} from './use-sales-team-composition';
export { useOrganisationProfile } from './use-organisation-profile';
export { useUsers, useAllUsers } from './use-users';
export {
  useSearchableUsersList,
  type SearchableUserSnapshot,
  type UseSearchableUsersListOptions,
} from './use-searchable-users-list';
export {
  useUser,
  useUserTarget,
  USER_TARGET_QUERY_KEY_PREFIX,
  DAILY_PRODUCTIVITY_KEY_PREFIX,
  useDailyProductivity,
  useBonusStatus,
  useVariableRemuneration,
  useUserPreferences,
  usePatchUserPreferences,
  usePatchUser,
  usePatchUserTarget,
  useClearSelectedPerformanceWarnings,
  useAcknowledgePerformanceWarning,
  usePaceNotice,
  useAcknowledgePaceNotice,
  useSubThresholdDailyCalls,
  useEngagementRange,
  useTravelRange,
  useDeleteUser,
  useRestoreUser,
  useDeleteUserPermanently,
} from './use-user';
export { useSalesAssignedClients } from './use-sales-assigned-clients';
export {
  useInviteUserMutation,
  useProvisionUserMutation,
  useReInviteUserMutation,
} from './use-invite-user';
export {
  useIntakeInvitations,
  useCreateIntakeInvitationMutation,
  useResendIntakeInvitationMutation,
  useDeleteIntakeInvitationMutation,
} from './use-employee-intake';
export { useTokenReady } from './use-token-ready';
export { useSessionSync } from './use-session-sync';
export { useSyncClerk } from './use-sync-clerk';
export { useMonthlyMetrics } from './use-monthly-metrics';
export { useMonthlyAttendance } from './use-monthly-attendance';
export { useAdjustUserAttendanceRecordMutation } from './use-attendance-mutations';
export { useAttendanceByDateRange } from './use-attendance-range';
export { usePayrollHoursAll } from './use-payroll-hours-all';
export { useFuelBalances, useFuelBalance, invalidateFuelBalances } from './use-fuel-allowance';
export { useDailyOverview, DAILY_OVERVIEW_QUERY_KEY_PREFIX } from './use-daily-overview';
export { useCheckIns, useCheckInsListReport, useCheckInStatus } from './use-check-ins';
export {
  useCheckInsReport,
  useCheckInsDispatchSummary,
  CHECK_INS_DOMAIN_REPORT_QUERY_KEY,
  CHECK_INS_DISPATCH_SUMMARY_QUERY_KEY,
} from './use-check-ins-report';
export { useTeamTargets, TEAM_TARGETS_QUERY_KEY } from './use-team-targets';
export {
  LEADS_QUERY_KEY_PREFIX,
  LEADS_LIST_PAGE_SIZE,
  type LeadsListHookOptions,
  type InvalidateLeadsScope,
  invalidateLeadQueries,
  useLeads,
  useLeadsInfinite,
  useUnassignedLeads,
  useUnassignedLeadsInfinite,
  useLeadsForUser,
  useLeadsReport,
  useLead,
  useLeadCalls,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useRestoreLeadMutation,
  useReactivateLeadMutation,
  useReassignLeadsMutation,
  useEngageDraftMutation,
  useEngageCampaignDraftMutation,
  useSendLeadEngageMutation,
  useSendBulkLeadEngageMutation,
  useImportLeadsMutation,
  useStartApifyLeadRunMutation,
  useImportApifyLeadsMutation,
  useDedupeLeadsMutation,
} from './use-leads';
export {
  useTasks,
  useTasksForUser,
  useTask,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useToggleJobStatusMutation,
  useCancelJobMutation,
  useCompleteSubtaskMutation,
  useUpdateSubtaskMutation,
  useDeleteSubtaskMutation,
  useOptimizedRoutes,
  useCalculateRoutesMutation,
  useCalculateMyRouteMutation,
  useTaskFlags,
  useCreateTaskFlagMutation,
  useUpdateTaskFlagMutation,
  useUpdateTaskFlagItemMutation,
  useCommentTaskFlagMutation,
  useDeleteTaskFlagMutation,
  useTaskFlagReports,
} from './use-tasks';
export {
  useLeaves,
  useLeaveInbox,
  useLeaveInboxAll,
  useLeaveReport,
  useCreateLeaveMutation,
  useApproveLeaveMutation,
  useRejectLeaveMutation,
  useCancelLeaveMutation,
  useDeleteLeaveMutation,
} from './use-leaves';
export {
  USER_WARNINGS_QUERY_KEY_PREFIX,
  useUserWarnings,
  useCreateWarningMutation,
  useUpdateWarningMutation,
  useRevokeWarningsMutation,
  useWarningsInbox,
  useDeleteWarningMutation,
} from './use-warnings';
export {
  PAYSLIPS_QUERY_KEY_PREFIX,
  type PayslipsListHookOptions,
  usePayslips,
  useUserPayslips,
  usePayslipDocument,
} from './use-payslips';
export {
  JOURNALS_QUERY_KEY_PREFIX,
  invalidateJournalQueries,
  useJournals,
  useJournal,
  useCreateJournalMutation,
  useUpdateJournalMutation,
  useJournalStatusMutation,
  useDeleteJournalMutation,
} from './use-journals';
export {
  CLAIMS_QUERY_KEY_PREFIX,
  invalidateClaimsQueries,
  useClaims,
  useClaimsInfinite,
  useClaim,
  useClaimGroups,
  useCreateClaimMutation,
  useCreateClaimGroupMutation,
  useDeleteClaimMutation,
  useDeleteClaimGroupMutation,
  useSubmitClaimGroupMutation,
  useGenerateShareTokenMutation,
  useUpdateClaimMutation,
} from './use-claims';
export {
  APPROVALS_QUERY_KEY_PREFIX,
  invalidateApprovalsQueries,
  useApprovals,
  useApproval,
  useApprovalStats,
  usePerformApprovalAction,
} from './use-approvals';
export { useApprovalsWebSocket } from './use-approvals-websocket';
export {
  STORE_PRODUCTS_QUERY_KEY_PREFIX,
  mapStoreProduct,
  useProductsInfinite,
} from './use-products';
export { useProfileSales } from './use-profile-sales';
export { useExchangeRates } from './use-exchange-rates';
export { useProfileQuotations, type ProfileQuotationsQueryData } from './use-profile-quotations';
export { useShopQuotations } from './use-shop-quotations';
export {
  useLinkedClientProfile,
  LINKED_CLIENT_FULL_PROFILE_QUERY_KEY,
} from './use-linked-client-profile';
export { useUpdateClientProfile } from './use-update-client-profile';
export {
  useInteractionsByLead,
  useCreateInteractionMutation,
} from './use-interactions';
export {
  IOT_DEVICES_QUERY_KEY_PREFIX,
  invalidateIotDeviceQueries,
  useCreateIotDeviceMutation,
  useDeleteIotDeviceMutation,
  useIotDevice,
  useIotDevices,
  useUpdateIotDeviceMutation,
  useUpdateIotDeviceStatusMutation,
} from './use-iot-devices';
export {
  CALLS_QUERY_KEY_PREFIX,
  useCalls,
  useCall,
  useRetryCallTranscriptMutation,
  useEnsureCallAudioMutation,
  useRateCallMutation,
  useStartCompanyCallMutation,
} from './use-calls';
export {
  performanceQueryKeys,
  usePerformanceDashboard,
  usePerformanceMasterData,
} from './use-performance-dashboard';
export { usePerformanceStoreYtd } from './use-performance-store-ytd';
export { useConsolidatedIncomeStatement } from './use-consolidated-income-statement';
export {
  PULSE_ME_QUERY_KEY,
  usePulseMe,
  useSubmitPulseMutation,
  usePulseDaily,
  usePulsePeople,
  useSavePulseContactFeedbackMutation,
  usePulseInsights,
  usePulseExecutive,
  usePulseCorrelations,
} from './use-pulse';
export {
  PERFORMANCE_POLICY_REPORT_QUERY_KEY,
  useAcknowledgePolicy,
  useAdvancePerformanceCase,
  useCreateWeeklyReview,
  useCustomerMap,
  useDecidePolicyException,
  useExportPolicyReport,
  useFinalisePolicyMonth,
  useMarketIntelStock,
  useMyAcknowledgement,
  useMyAgreement,
  useMyPolicyDashboard,
  useOpenPerformanceCase,
  usePerformanceCases,
  usePolicyExceptions,
  useAdjustedTargets,
  usePolicyReport,
  useSignMyAgreement,
  useSignWeeklyReview,
  useUpdateWeeklyReview,
  useUpsertAgreement,
  useUserAgreement,
  useVerificationQueue,
  useWeeklyReviews,
} from './use-performance-policy';
export {
  STORE_OPERATIONS_QUERY_KEY,
  useStockTakeManagement,
  useStoreOperationsDashboard,
  useStoreViewDayDetail,
} from './use-store-operations';
export {
  EPOD_QUERY_KEY,
  canCancelDelivery,
  canDeleteDelivery,
  canReactivateDelivery,
  filterAssignableOrders,
  filterDeliveries,
  useAssignDeliveriesBatchMutation,
  useAssignDeliveryMutation,
  useAssignableOrders,
  useCancelDeliveryMutation,
  useCancelRouteDeliveriesMutation,
  useDeleteDeliveryMutation,
  useReactivateDeliveryMutation,
  useReassignDeliveryMutation,
  useDeliveries,
  useDelivery,
  useDeliveryDrivers,
  useDeliveryPdfMutation,
  useAcceptRoutePlanMutation,
  useEditRouteMutation,
  useLogRouteInconvenienceMutation,
  useMarkRouteReadyMutation,
  usePlanRouteMutation,
  useSetRouteSleepoverMutation,
} from './use-epod';
export {
  TAKEOFF_QUERY_KEY,
  useTakeoff,
  useTakeoffBatchMutation,
  useTakeoffSystems,
  useTakeoffs,
  useSaveTakeoffMutation,
  useDeleteTakeoffMutation,
  useIssueTakeoffMutation,
} from './use-takeoff';
export {
  useInspections,
  useInspectionTemplates,
  useCreateInspectionMutation,
  useCalculateInspectionScoreMutation,
} from './use-inspections';
export {
  useFeedbackInbox,
  useFeedbackStats,
  useUpdateFeedbackMutation,
} from './use-feedback';
export {
  useGeofences,
  useGeofenceAreas,
  useGeofenceEvents,
  useSaveGeofenceMutation,
  useDeleteGeofenceMutation,
} from './use-geofences';
export { useDocumentsLibrary, useCreateDocumentRecordMutation } from './use-documents-library';
export * from './use-knowledge';
export {
  useNavIntelCounts,
  useMarkNavIntelRead,
  useMarkNavIntelReadOnOpen,
  navIntelSectionForPath,
  NAV_INTEL_COUNTS_QUERY_KEY,
} from './use-nav-intel';
export {
  useQuotationConversionStatus,
  useConvertQuotationMutation,
  useRollbackQuotationMutation,
} from './use-quotation-conversion';
