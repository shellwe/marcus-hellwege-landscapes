using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Landscaper.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddSiteSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SiteSettings",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    HeroHeadline = table.Column<string>(type: "TEXT", nullable: false),
                    HeroText = table.Column<string>(type: "TEXT", nullable: false),
                    HeroPhotoId = table.Column<int>(type: "INTEGER", nullable: true),
                    AboutText = table.Column<string>(type: "TEXT", nullable: false),
                    Phone = table.Column<string>(type: "TEXT", nullable: false),
                    Email = table.Column<string>(type: "TEXT", nullable: false),
                    Hours = table.Column<string>(type: "TEXT", nullable: false),
                    Street = table.Column<string>(type: "TEXT", nullable: false),
                    City = table.Column<string>(type: "TEXT", nullable: false),
                    State = table.Column<string>(type: "TEXT", nullable: false),
                    Zip = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiteSettings", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SiteSettings_Photos_HeroPhotoId",
                        column: x => x.HeroPhotoId,
                        principalTable: "Photos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.InsertData(
                table: "SiteSettings",
                columns: new[] { "Id", "AboutText", "City", "Email", "HeroHeadline", "HeroPhotoId", "HeroText", "Hours", "Phone", "State", "Street", "Zip" },
                values: new object[] { 1, "", "Your Town", "info@example.com", "Outdoor spaces, built to last", null, "Patios, walls, walkways and planting, designed around your property.", "Mon-Fri, 8am-5pm", "(555) 123-4567", "ST", "123 Example Road", "00000" });

            migrationBuilder.CreateIndex(
                name: "IX_SiteSettings_HeroPhotoId",
                table: "SiteSettings",
                column: "HeroPhotoId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SiteSettings");
        }
    }
}
