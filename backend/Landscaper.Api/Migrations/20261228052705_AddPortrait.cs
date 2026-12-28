using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Landscaper.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddPortrait : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PortraitKey",
                table: "SiteSettings",
                type: "TEXT",
                nullable: true);

            migrationBuilder.UpdateData(
                table: "SiteSettings",
                keyColumn: "Id",
                keyValue: 1,
                column: "PortraitKey",
                value: null);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PortraitKey",
                table: "SiteSettings");
        }
    }
}
