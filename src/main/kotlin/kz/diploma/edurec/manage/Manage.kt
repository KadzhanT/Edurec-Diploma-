package kz.diploma.edurec.manage

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import jakarta.validation.constraints.NotEmpty
import kz.diploma.edurec.common.NotFoundException
import kz.diploma.edurec.interaction.Interaction
import kz.diploma.edurec.student.StudentDto
import kz.diploma.edurec.student.StudentRepository
import kz.diploma.edurec.student.toDto
import org.bson.Document
import org.springframework.data.mongodb.core.MongoTemplate
import org.springframework.data.mongodb.core.aggregation.Aggregation
import org.springframework.data.mongodb.core.aggregation.ConditionalOperators
import org.springframework.data.mongodb.core.aggregation.ComparisonOperators
import org.springframework.stereotype.Service
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RestController
import java.time.Instant
import java.util.Date

/** One row of the management table: profile plus activity aggregates. */
data class StudentSummaryDto(
    val id: String,
    val email: String,
    val fullName: String,
    val faculty: String?,
    val group: String?,
    val yearOfStudy: Int?,
    val roles: Set<String>,
    val interactionCount: Long,
    val enrollCount: Long,
    val completeCount: Long,
    val avgGrade: Double?,
    val avgRating: Double?,
    val lastActivity: Instant?,
)

data class UpdateRolesRequest(@field:NotEmpty val roles: Set<String>)

@Service
class ManageService(private val students: StudentRepository, private val mongo: MongoTemplate) {
    /** All users with aggregates. One `$group` over the event log, joined in memory with the student list. */
    fun studentSummaries(): List<StudentSummaryDto> {
        fun countOf(type: String) = ConditionalOperators.`when`(ComparisonOperators.valueOf("type").equalToValue(type)).then(1).otherwise(0)
        fun valueIf(type: String) =
            ConditionalOperators.`when`(ComparisonOperators.valueOf("type").equalToValue(type)).thenValueOf("value").otherwise("\$\$REMOVE")

        val agg = Aggregation.newAggregation(
            Aggregation.group("studentId")
                .count().`as`("interactionCount")
                .sum(countOf("ENROLL")).`as`("enrollCount")
                .sum(countOf("COMPLETE")).`as`("completeCount")
                .avg(valueIf("GRADE")).`as`("avgGrade")
                .avg(valueIf("RATE")).`as`("avgRating")
                .max("occurredAt").`as`("lastActivity"),
        )
        val stats = mongo.aggregate(agg, Interaction::class.java, Document::class.java).mappedResults.associateBy { it.getString("_id") }

        return students.findAll().map { s ->
            val d = stats[s.id]
            StudentSummaryDto(
                id = s.id!!, email = s.email, fullName = s.fullName, faculty = s.faculty, group = s.group,
                yearOfStudy = s.yearOfStudy, roles = s.roles,
                interactionCount = d?.num("interactionCount")?.toLong() ?: 0,
                enrollCount = d?.num("enrollCount")?.toLong() ?: 0,
                completeCount = d?.num("completeCount")?.toLong() ?: 0,
                avgGrade = d?.num("avgGrade")?.toDouble(),
                avgRating = d?.num("avgRating")?.toDouble(),
                lastActivity = (d?.get("lastActivity") as? Date)?.toInstant(),
            )
        }
    }

    fun updateRoles(id: String, roles: Set<String>): StudentDto {
        require(roles.all { it in ROLES }) { "Unknown role, allowed: $ROLES" }
        val student = students.findById(id).orElseThrow { NotFoundException("User $id not found") }
        return students.save(student.copy(roles = roles)).toDto()
    }

    private fun Document.num(key: String) = get(key) as? Number

    companion object {
        val ROLES = setOf("STUDENT", "MANAGER", "ADMIN")
    }
}

@RestController
@Tag(name = "Management", description = "Student analytics (MANAGER, ADMIN) and user roles (ADMIN)")
class ManageController(private val service: ManageService) {
    @GetMapping("/api/manage/students")
    @Operation(summary = "All users with activity aggregates (manager, admin)")
    fun students() = service.studentSummaries()

    @PutMapping("/api/admin/users/{id}/roles")
    @Operation(summary = "Replace the roles of a user (admin)")
    fun updateRoles(@PathVariable id: String, @Valid @RequestBody req: UpdateRolesRequest) = service.updateRoles(id, req.roles)
}
