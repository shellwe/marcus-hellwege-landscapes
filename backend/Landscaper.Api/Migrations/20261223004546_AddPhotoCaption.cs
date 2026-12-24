using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Landscaper.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddPhotoCaption : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Caption",
                table: "Photos",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Caption",
                table: "Photos");
        }
    }
}
